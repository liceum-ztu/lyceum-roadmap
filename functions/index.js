const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");
const { getMessaging } = require("firebase-admin/messaging");
const logger = require("firebase-functions/logger");

initializeApp();

exports.sendContentNotificationPush = onDocumentCreated(
  { document: "notifications/{notificationId}", region: "europe-west1" },
  async (event) => {
    const notification = event.data && event.data.data();
    if (!notification) return;

    const title = String(notification.title || "Оновлення дорожньої карти").slice(0, 120);
    const body = String(notification.body || "На сайті Наукового ліцею з’явилася нова інформація.").slice(0, 240);
    const url = String(notification.url || "https://liceum-ztu.github.io/lyceum-roadmap/");

    const tokenDocs = await getFirestore().collection("pushTokens").get();
    const tokenOwners = [];
    tokenDocs.forEach((snapshot) => {
      const tokens = snapshot.data().tokens;
      if (Array.isArray(tokens)) {
        tokens.filter((token) => typeof token === "string" && token.length > 0)
          .forEach((token) => tokenOwners.push({ token, ref: snapshot.ref }));
      }
    });

    if (!tokenOwners.length) {
      logger.info("No registered FCM devices for notification", { notificationId: event.params.notificationId });
      return;
    }

    const invalidByDocument = new Map();
    for (let offset = 0; offset < tokenOwners.length; offset += 500) {
      const chunk = tokenOwners.slice(offset, offset + 500);
      const response = await getMessaging().sendEachForMulticast({
        tokens: chunk.map((entry) => entry.token),
        data: {
          title,
          body,
          url,
          notificationId: String(event.params.notificationId)
        },
        webpush: { headers: { Urgency: "high" } }
      });

      response.responses.forEach((result, index) => {
        if (!result.success && [
          "messaging/registration-token-not-registered",
          "messaging/invalid-registration-token"
        ].includes(result.error && result.error.code)) {
          const ownerRef = chunk[index].ref;
          if (!invalidByDocument.has(ownerRef.path)) invalidByDocument.set(ownerRef.path, { ref: ownerRef, tokens: [] });
          invalidByDocument.get(ownerRef.path).tokens.push(chunk[index].token);
        }
      });
    }

    for (const entry of invalidByDocument.values()) {
      await entry.ref.update({ tokens: FieldValue.arrayRemove(...entry.tokens) });
    }

    logger.info("Push notification processed", {
      notificationId: event.params.notificationId,
      registeredDevices: tokenOwners.length,
      cleanedTokenDocuments: invalidByDocument.size
    });
  }
);
