import { club, indexable, tel, write } from "@/lib/club";
import { t } from "@/lib/locale";

export function PrivacyNotice() {
  return (
    <div className="reading privacyNotice">
      <p className="storyCredit">
        {t(
          "Site de L’Usine · 24 décembre 2026",
          "L’Usine website · 24 December 2026",
        )}
      </p>
      <p>
        {t(
          "Vous pouvez consulter les cours et comparer les abonnements sans vous connecter. Pour réserver, vous passez dans l’espace membre. Les deux services ont des usages différents de vos données.",
          "You can browse classes and compare memberships without signing in. Bookings take place in the member area. The two services use your data in different ways.",
        )}
      </p>
      <nav aria-label={t("Dans cette notice", "On this page")}>
        <a href="#contact">{t("Vos demandes", "Enquiries")}</a>
        <a href="#app">{t("Votre compte", "Your account")}</a>
        <a href="#rights">{t("Vos droits", "Your rights")}</a>
      </nav>
      <h2>{t("Qui exploite le site ?", "Who runs the website?")}</h2>
      <p>
        {t(
          "EXIAL SA (CHE-113.949.718) exploite L’Usine Sports Club et publie ce site. Elle est responsable du traitement de vos données.",
          "EXIAL SA (CHE-113.949.718) operates L’Usine Sports Club and publishes this website. It is the data controller.",
        )}
      </p>
      <address>
        {club.street}, {club.city}, {t("Suisse", "Switzerland")}
        <br />
        <a href={tel}>{club.phone}</a>
        {" · "}
        <a href={write(t("Confidentialité", "Privacy"))}>{club.email}</a>
      </address>
      <h2 id="contact">
        {t("Quand vous contactez la réception", "When you contact reception")}
      </h2>
      {indexable ? (
        <>
          <p>
            {t(
              "Quand vous envoyez le formulaire, la réception reçoit par e-mail votre nom, votre adresse e-mail, votre numéro de téléphone si vous l’avez indiqué, vos choix et votre message. Elle utilise ces informations pour répondre à votre question ou convenir d’un rendez-vous.",
              "When you submit the form, reception receives your name, email address, optional phone number, selections and message by email. Staff use these details to reply to your enquiry or arrange an appointment.",
            )}
          </p>
          <p>
            {t(
              "Le site ne tient pas de fichier des demandes. Le relais utilise l’adresse IP pour limiter les envois par minute. Pour éviter les doubles envois, le service d’envoi garde temporairement une empreinte technique de votre demande. La fenêtre de détection est de cinq minutes. Le courriel reste dans la messagerie du club pour le suivi de votre demande.",
              "The website keeps no enquiry database. The relay uses the IP address to limit submissions per minute. The delivery service temporarily holds a digital fingerprint of your request to detect duplicate submissions within five minutes. The email itself remains in the club’s mailbox so staff can follow up.",
            )}
          </p>
        </>
      ) : (
        <p>
          {t(
            "Vous consultez une version d’essai. Les champs de démonstration restent dans votre navigateur. Utilisez des coordonnées fictives. Le lien vers le formulaire officiel ouvre le site actuel du club sans lui transmettre votre saisie. Sa propre notice s’y applique.",
            "This is a preview. Demo entries stay in your browser. Use sample details. The official contact form opens on the club’s current website without transferring anything you typed here. Its own privacy notice applies there.",
          )}
        </p>
      )}
      <p>
        {t(
          "Si vous choisissez d’écrire par e-mail, le message part quand vous l’envoyez dans votre messagerie. Pour toute question sur votre santé, appelez le club avant de partager des renseignements médicaux.",
          "If you choose email, your message is sent only when you send it in your email app. Please call the club before sharing any medical information.",
        )}
      </p>
      <h2 id="app">
        {t(
          "Le planning et votre compte membre",
          "Timetable and member account",
        )}
      </h2>
      <p>
        {t(
          "Le site affiche le planning public du club. Quand vous ouvrez une séance dans l’espace membre, le lien peut préciser le jour, la durée et la plage horaire. Vous choisissez et confirmez votre réservation dans cet espace. Ce site ne consulte ni vos réservations personnelles, ni vos paiements, ni vos bilans InBody.",
          "This website displays the club’s public timetable. Links to the member area can include the day, class duration and time of day. You select and confirm a booking there. This website does not access your bookings, payments or InBody results.",
        )}
      </p>
      <p>
        <a href={club.appPrivacy}>
          {t(
            "Consulter la politique de confidentialité de l’app",
            "Read the app privacy policy",
          )}
        </a>
        <br />
        <a href={club.appPrivacy + "#suppression"}>
          {t(
            "Demander la suppression de votre compte",
            "Request account deletion",
          )}
        </a>
      </p>
      <h2>{t("Navigation et hébergement", "Browsing and hosting")}</h2>
      <p>
        {t(
          "Votre navigateur communique des informations techniques, dont l’adresse IP, la page demandée, l’heure et le type de navigateur. Elles servent à afficher le site, à diagnostiquer les erreurs et à limiter les envois abusifs.",
          "Your browser sends technical information including your IP address, the page requested, the time and browser type. This helps us display the site, diagnose errors and limit unwanted submissions.",
        )}
      </p>
      {indexable ? (
        <p>
          {t(
            "L’hébergeur et le prestataire de messagerie traitent les données nécessaires au fonctionnement du site et à la transmission des demandes.",
            "The hosting and email providers process the data needed to run the website and deliver enquiries.",
          )}
        </p>
      ) : (
        <p>
          {t(
            "Cette version d’essai est hébergée sur un serveur privé et diffusée par Cloudflare. Cloudflare peut traiter des données techniques aux États-Unis et indique s’appuyer sur le cadre de protection des données Suisse–États-Unis pour ces transferts. ",
            "This preview runs on a private server and uses Cloudflare to deliver pages. Cloudflare may process technical data in the United States and states that it relies on the Swiss–US Data Privacy Framework for those transfers. ",
          )}
          <a href="https://www.cloudflare.com/privacypolicy/">
            {t("Politique de Cloudflare", "Cloudflare privacy policy")}
          </a>
        </p>
      )}
      <p>
        {t(
          "Votre choix de thème clair ou sombre est enregistré sur cet appareil jusqu’à ce que vous le changiez ou effaciez les données du site. Les vidéos sont servies directement par le site. Nous n’intégrons aucun traceur publicitaire sur ces pages.",
          "Your colour preference is stored on this device until you change it or clear site data. Videos play directly from our website. We do not embed advertising trackers on these pages.",
        )}
      </p>
      <h2 id="rights">
        {t("Comment exercer vos droits ?", "How can you exercise your rights?")}
      </h2>
      <p>
        {t(
          "Pour demander l’accès à vos données, leur rectification ou leur effacement, précisez la demande concernée et sa date approximative. Les obligations légales de conservation restent applicables. ",
          "To request access, correction or deletion, let us know which enquiry you mean and roughly when you made it. Legal retention requirements still apply. ",
        )}
        <a href={write(t("Mes données personnelles", "My personal data"))}>
          {t("Écrire à la réception", "Email reception")}
        </a>
      </p>
      <p>
        {t(
          "Vous pouvez également vous adresser au ",
          "You may also contact the ",
        )}
        <a
          href={t(
            "https://www.edoeb.admin.ch/fr",
            "https://www.edoeb.admin.ch/en",
          )}
        >
          {t(
            "Préposé fédéral à la protection des données et à la transparence (PFPDT)",
            "Swiss Federal Data Protection and Information Commissioner (FDPIC)",
          )}
        </a>
        .
      </p>
    </div>
  );
}
