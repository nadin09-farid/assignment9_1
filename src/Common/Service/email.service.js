import nodemailer from "nodemailer";

export async function sendEmail({ to, subject, text }) {

    const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
            user: process.env.EMAIL,
            pass: process.env.EMAIL_PASSWORD
        }
    });

    await transporter.sendMail({
        from: `"Saraha App" <${process.env.EMAIL}>`,
        to,
        subject,
        text
    });
};