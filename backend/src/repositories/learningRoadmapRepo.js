import { learningRoadmaps } from "../config/firebase.js";

export async function listByUser(userId) {
  const snap = await learningRoadmaps
    .where("userId", "==", userId)
    .orderBy("updatedAt", "desc")
    .get();
  return snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
}

export async function countByUser(userId) {
  const snap = await learningRoadmaps.where("userId", "==", userId).count().get();
  return snap.data().count;
}

export default {
  listByUser,
  countByUser,
};
