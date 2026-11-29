import nodemailer from "nodemailer";
import fs from "fs";
import path from "path";

const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
});

async function sendResetEmail(email, link, subject = "Reset your password") {
  const templatePath = path.join(
    process.cwd(),
    "templates/resetPassword.template.html"
  );

  let html = await fs.promises.readFile(templatePath, "utf8");

  html = html.replace(/{{RESET_LINK}}/g, link);

  await transporter.sendMail({
    from: `${process.env.WEBSITE_NAME} <${process.env.EMAIL_USER}>`,
    to: email,
    subject,
    html,
  });
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function renderPlainEmail(value) {
  const email = escapeHtml(value);
  const separatorIndex = email.indexOf("@");

  if (separatorIndex < 0) {
    return email;
  }

  const domain = email.slice(separatorIndex + 1);
  const domainDotIndex = domain.indexOf(".");
  const plainDomain = domainDotIndex < 0
    ? domain
    : `${domain.slice(0, domainDotIndex)}\u200B${domain.slice(domainDotIndex)}`;

  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="display:inline-table; vertical-align:middle;"><tr><td style="padding:0; color:#000000;">${email.slice(0, separatorIndex)}</td><td style="padding:0; color:#000000;">@</td><td style="padding:0; color:#000000;">${plainDomain}</td></tr></table>`;
}

export async function sendReservationConfirmation(reservation) {
  const templatePath = path.join(
    process.cwd(),
    "templates/reservationConfirmation.template.html"
  );

  let html = await fs.promises.readFile(templatePath, "utf8");
  const details = {
    WEBSITE_NAME: process.env.WEBSITE_NAME || "Our Restaurant",
    RESERVATION_ID: reservation._id,
    NAME: reservation.name,
    EMAIL: reservation.email,
    PHONE: reservation.phone || "Not provided",
    DATE: reservation.date,
    TIME: reservation.time,
    PERSON: reservation.person,
    TABLE_NUMBER: (reservation.tableNumbers?.length ? reservation.tableNumbers : [reservation.tableNumber]).filter(Boolean).join(", "),
  };

  for (const [key, value] of Object.entries(details)) {
    const displayValue = key === "EMAIL" ? renderPlainEmail(value) : escapeHtml(value);
    html = html.replaceAll(`{{${key}}}`, displayValue);
  }

  await transporter.sendMail({
    from: `${process.env.WEBSITE_NAME} <${process.env.EMAIL_USER}>`,
    to: reservation.email,
    subject: `Reservation confirmed - ${process.env.WEBSITE_NAME || "Our Restaurant"}`,
    html,
  });
}

export default sendResetEmail;