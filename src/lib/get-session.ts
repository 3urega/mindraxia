import { getSession } from './session';
import { prisma } from './prisma';
import { ADMIN_ALWAYS_AVAILABLE } from './admin-access';

const userSelect = {
  id: true,
  email: true,
  name: true,
} as const;

/**
 * Obtiene el usuario actual desde la sesión
 * @returns Usuario actual (sin password) o null si no hay sesión
 */
export async function getCurrentUser(): Promise<{
  id: string;
  email: string;
  name: string;
} | null> {
  try {
    const userId = await getSession();

    if (userId) {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: userSelect,
      });

      if (user) {
        return user;
      }
    }

    // En local el admin está abierto: usar el primer usuario de la BD
    if (ADMIN_ALWAYS_AVAILABLE) {
      return await prisma.user.findFirst({
        orderBy: { createdAt: 'asc' },
        select: userSelect,
      });
    }

    return null;
  } catch (error) {
    console.error('Error getting current user:', error);
    return null;
  }
}

