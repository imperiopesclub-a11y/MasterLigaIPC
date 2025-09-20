/**
 * Import function triggers from their respective submodules:
 *
 * import {onCall} from "firebase-functions/v2/https";
 * import {onDocumentWritten} from "firebase-functions/v2/document";
 *
 * See a full list of supported triggers at https://firebase.google.com/docs/functions
 */

import { onDocumentWritten } from "firebase-functions/v2/firestore";
import * as logger from "firebase-functions/logger";
import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore }from "firebase-admin/firestore";

// Initialize Firebase Admin SDK
initializeApp();
const auth = getAuth();
const db = getFirestore();

// Sets a custom claim on a user account when their document in /users is created or updated.
// This is triggered by Firestore events.
exports.setUserClaim = onDocumentWritten("users/{userId}", async (event) => {
    // Get the user data from the Firestore document that was written.
    const userDoc = event.data?.after.data();
    if (!userDoc) {
        logger.info("User document data is missing.");
        return;
    }

    const userId = event.params.userId;
    const role = userDoc.role;

    try {
        const user = await auth.getUser(userId);

        // Determine the custom claim based on the user's role.
        const customClaims = {
            admin: role === "ADM",
        };

        // Only set claims if they are different from what's already there.
        // This prevents unnecessary writes and potential loop triggers.
        if (user.customClaims?.admin !== customClaims.admin) {
            await auth.setCustomUserClaims(userId, customClaims);
            logger.info(`Custom claim set for user ${userId}:`, customClaims);
        }
    } catch (error) {
        logger.error(`Error setting custom claim for user ${userId}:`, error);
    }
});
