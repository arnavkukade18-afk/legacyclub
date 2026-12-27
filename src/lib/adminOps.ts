import { addDoc, collection } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';

export async function logAdminAction(params: {
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
}) {
  const user = auth.currentUser;
  if (!user) return;
  try {
    await addDoc(collection(db, 'activity_logs'), {
      adminUid: user.uid,
      adminEmail: user.email || '',
      action: params.action.slice(0, 120),
      entityType: params.entityType.slice(0, 64),
      entityId: params.entityId.slice(0, 128),
      summary: params.summary.slice(0, 600),
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Failed to write audit log:', error);
  }
}

export async function sendInAppNotification(params: {
  userId: string;
  title: string;
  message: string;
  type: string;
}) {
  try {
    await addDoc(collection(db, 'notifications'), {
      userId: params.userId,
      title: params.title.slice(0, 160),
      message: params.message.slice(0, 1000),
      type: params.type.slice(0, 64),
      read: false,
      emailDeliveryStatus: 'not_configured',
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Failed to create notification:', error);
  }
}
