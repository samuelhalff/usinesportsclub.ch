// Test-only service. Run on an internal Docker network with no external route.
import { SMTPServer } from "smtp-server";
import nodemailer from "nodemailer";
import { contactServer } from "./relay.mjs";
const sink = new SMTPServer({
  disabledCommands: ["AUTH", "STARTTLS"],
  disableReverseLookup: true,
  onData(stream, session, done) {
    let message = "";
    stream.on("data", (chunk) => {
      message += chunk;
    });
    stream.on("end", () => {
      if (
        !message.includes("Reply-To: Test <test@example.org>") ||
        !message.includes("To: reception@usinesportsclub.ch") ||
        !message.includes("LOCAL-FORM-")
      )
        return done(Error("test rejection"));
      console.log("SMTP local accepté");
      done();
    });
  },
});
sink.listen(2525, "127.0.0.1", () => {
  const transport = nodemailer.createTransport({
    host: "127.0.0.1",
    port: 2525,
    ignoreTLS: true,
  });
  contactServer(transport, "test@example.invalid").listen(8081, () =>
    console.log("READY"),
  );
});
