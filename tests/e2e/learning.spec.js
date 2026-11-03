import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { templateInput } from "./fixtures.js";

const api = process.env.E2E_API_URL ?? "http://localhost:4000/api";
const password = "RegressionStudent!123";

async function call(client, method, path, status, data) {
  const response = await client.fetch(api + path, { method, data });
  const body = await response.text();
  expect(response.status(), method + " " + path + " " + (response.ok() ? "" : body)).toBe(status);
  if (!body) return undefined;
  const payload = JSON.parse(body);
  return payload.data ?? payload.user;
}

test("un participante autorizado se inscribe, entrega, aprueba y verifica su certificado", async ({ page, playwright }) => {
  const admin = await playwright.request.newContext();
  const outsider = await playwright.request.newContext();
  try {
    await call(admin, "POST", "/auth/login", 200, {
      email: process.env.E2E_ADMIN_EMAIL ?? "admin@example.gov",
      password: process.env.E2E_ADMIN_PASSWORD ?? "RegressionAdmin!123"
    });
    const student = page.context().request;
    const suffix = randomUUID();
    const email = "student-" + suffix + "@example.test";
    const account = { email, password, firstName: "Prueba", lastName: "Participante" };
    await call(student, "POST", "/auth/register", 403, account);
    await call(admin, "POST", "/users/authorized-emails", 201, { email, role: "student" });
    await call(student, "POST", "/auth/register", 201, account);
    await call(student, "POST", "/auth/register", 409, account);
    await page.goto("/login");
    await page.getByLabel("Correo electrónico").fill(email);
    await page.getByLabel("Contraseña", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Iniciar sesión", exact: true }).click();
    await expect(page).toHaveURL(/\/learning$/);
    const user = await call(student, "GET", "/auth/me", 200);
    await call(student, "GET", "/settings", 403);
    const template = await call(admin, "POST", "/certificates/templates", 201, templateInput("E2E " + suffix));
    const course = await call(admin, "POST", "/courses", 201, {
      title: "Curso E2E " + suffix,
      description: "Curso para comprobar el ciclo académico",
      category: "Pruebas", difficulty: "BEGINNER", durationMinutes: 5, passingGrade: 70,
      accessType: "USERS", accessUserIds: [user.id], certificateTemplateId: template.id
    });
    await call(admin, "PATCH", "/courses/" + course.id, 400, { status: "PUBLISHED" });
    const block = await call(admin, "POST", "/blocks", 201, { courseId: course.id, title: "Bloque E2E" });
    const topic = await call(admin, "POST", "/topics", 201, { blockId: block.id, title: "Lección E2E" });
    const assignment = {
      topicId: topic.id, type: "ASSIGNMENT", points: 10, maxAttempts: 1,
      content: { fields: [{ label: "Respuesta", type: "textarea", required: true }] }
    };
    const first = await call(admin, "POST", "/activities", 201, { ...assignment, title: "Primera tarea" });
    const second = await call(admin, "POST", "/activities", 201, { ...assignment, title: "Segunda tarea" });
    await call(student, "PATCH", "/courses/" + course.id, 403, { status: "PUBLISHED" });
    await call(admin, "PATCH", "/courses/" + course.id, 200, { status: "PUBLISHED" });
    await page.reload();
    const card = page.getByRole("article").filter({ hasText: course.title });
    await card.getByRole("button", { name: "Inscribirme" }).click();
    await card.getByRole("link", { name: "Abrir curso" }).click();
    await expect(page).toHaveURL(new RegExp("/courses/" + course.id + "/class$"));
    const enrollments = await call(student, "GET", "/enrollments?mine=true", 200);
    const enrollment = enrollments.find(item => item.courseId === course.id);
    expect(enrollment?.id).toBeTruthy();
    const claim = "/certificates/enrollments/" + enrollment.id + "/claim";
    const outsiderEmail = "outsider-" + suffix + "@example.test";
    await call(admin, "POST", "/users/authorized-emails", 201, { email: outsiderEmail, role: "student" });
    await call(outsider, "POST", "/auth/register", 201, { ...account, email: outsiderEmail });
    await call(outsider, "POST", "/auth/login", 200, { email: outsiderEmail, password });
    const outsiderCatalog = await call(outsider, "GET", "/courses/catalog", 200);
    expect(outsiderCatalog.map(item => item.id)).not.toContain(course.id);
    await call(outsider, "POST", claim, 403);
    await call(student, "POST", claim, 409);
    const attemptPath = id => "/progress/activities/" + id + "/attempts";
    const answer = { response: { Respuesta: "Evidencia de aprendizaje" } };
    await call(student, "POST", attemptPath(second.id), 409, answer);
    await call(student, "POST", attemptPath(first.id), 400, { response: {} });
    for (const activity of [first, second]) {
      const attempt = await call(student, "POST", attemptPath(activity.id), 201, answer);
      expect(attempt.status).toBe("PENDING_REVIEW");
      await call(student, "POST", attemptPath(activity.id), 409, answer);
      const review = "/grades/attempts/" + attempt.id + "/review";
      await call(student, "PATCH", review, 403, { score: 10 });
      await call(admin, "PATCH", review, 400, { score: 11 });
      const graded = await call(admin, "PATCH", review, 200, { score: 10 });
      expect(graded.status).toBe("GRADED");
      await call(admin, "PATCH", review, 409, { score: 10 });
    }
    const certificate = await call(student, "POST", claim, 201);
    const publicClient = await playwright.request.newContext();
    try {
      const verified = await call(publicClient, "GET", "/certificates/verify/" + certificate.certificateId, 200);
      expect(verified.certificateId).toBe(certificate.certificateId);
    } finally {
      await publicClient.dispose();
    }
    await call(student, "POST", "/auth/logout", 204);
    await call(student, "GET", "/auth/me", 401);
    await call(student, "POST", "/auth/forgot-password", 202, { email });
    const mailpit = process.env.E2E_MAILPIT_URL ?? "http://localhost:8025";
    let messageId;
    await expect.poll(async () => {
      const response = await student.get(mailpit + "/api/v1/messages");
      if (!response.ok()) return undefined;
      const inbox = await response.json();
      messageId = inbox.messages.find(message => message.To.some(recipient => recipient.Address === email))?.ID;
      return messageId;
    }).toBeTruthy();
    const message = await student.get(mailpit + "/api/v1/message/" + messageId);
    expect(message.ok()).toBeTruthy();
    const token = (await message.json()).Text.match(/token=([a-f0-9]{64})/)?.[1];
    expect(token).toBeTruthy();
    const newPassword = "NewRegressionStudent!456";
    await call(student, "POST", "/auth/reset-password", 200, { token, password: newPassword });
    await call(student, "POST", "/auth/reset-password", 400, { token, password: newPassword });
    await call(student, "POST", "/auth/login", 401, { email, password });
    await call(student, "POST", "/auth/login", 200, { email, password: newPassword });
  } finally {
    await outsider.dispose();
    await admin.dispose();
  }
});
