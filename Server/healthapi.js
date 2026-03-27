import axios from 'axios';
import sgMail from '@sendgrid/mail';
import dotenv from 'dotenv';
dotenv.config();

// Fonction pour tester l'API
async function checkApi(apiUrl) {
  try {
    const response = await axios.get(apiUrl, { timeout: 50000 });
    if (response.status === 200) {
      console.log("L'API répond correctement.");
      return true;
    } else {
      console.log(`Erreur de l'API : ${response.status}`);
      return false;
    }
  } catch (error) {
    console.log(`Erreur de connexion à l'API : ${error.message}`);
    return false;
  }
}

// Fonction pour envoyer un email
async function sendEmail(subject, body, toEmail) {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
  const msg = {
    to: toEmail,
    from: process.env.SENDGRID_EMAIL_FROM || 'AI DiagMe <noreply@aidiagme.com>',
    subject: subject,
    text: body,
    html: body,
  };
  sgMail.send(msg);
}

// URL de l'API et email du destinataire
const apiUrl = `https://${process.env.HOST}/status`;
console.log(apiUrl);
//const apiUrl = 'http://4.233.139.202:3000/status';
const recipientEmail = 'benzakin@gmail.com';

// Fonction principale pour tester l'API et envoyer un e-mail si elle ne répond pas
function checkApiAndSendEmail() {
  checkApi(apiUrl).then((apiRespond) => {
    if (!apiRespond) {
      const subject = `Alerte : Serveur ${process.env.HOST} non disponible`;
      //const subject = 'Alerte : Serveur de PROD API non disponible';
      const body = `L'API à l'URL ${apiUrl} ne répond pas. Merci de vérifier.`;
      sendEmail(subject, body, recipientEmail);
    }
  });
}

// Appeler la fonction toutes les 10 minutes (600 000 millisecondes)
setInterval(checkApiAndSendEmail, 1800000); // 1800000 ms = 30 minutes

// Lancer un premier test immédiatement avant le premier intervalle
checkApiAndSendEmail();
