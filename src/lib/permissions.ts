import prisma from "@/lib/db";

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: string;
  companyId: string;
}

/**
 * Check if a user can access a given property.
 * - ADMIN and MANAGER can access all properties within their company.
 * - HOMEOWNER can only access properties they own.
 */
export async function canAccessProperty(
  user: SessionUser,
  propertyId: string
): Promise<boolean> {
  if (user.role === "ADMIN" || user.role === "MANAGER") {
    const property = await prisma.property.findUnique({
      where: { id: propertyId },
      select: { owner: { select: { companyId: true } } },
    });
    // Ensure the property belongs to the user's company
    return property?.owner?.companyId === user.companyId;
  }

  if (user.role === "HOMEOWNER") {
    const property = await prisma.property.findUnique({
      where: { id: propertyId },
      select: { ownerId: true },
    });
    return property?.ownerId === user.id;
  }

  return false;
}

/**
 * Check if a user can manage (create/edit/cancel) reservations.
 * Only ADMIN and MANAGER roles.
 */
export function canManageReservations(user: SessionUser): boolean {
  return user.role === "ADMIN" || user.role === "MANAGER";
}

/**
 * Check if a user can view owner statements for a given property.
 * - ADMIN and MANAGER can view all statements in their company.
 * - HOMEOWNER can view statements for properties they own.
 */
export async function canViewStatements(
  user: SessionUser,
  propertyId: string
): Promise<boolean> {
  if (user.role === "ADMIN" || user.role === "MANAGER") {
    return true;
  }

  if (user.role === "HOMEOWNER") {
    const property = await prisma.property.findUnique({
      where: { id: propertyId },
      select: { ownerId: true },
    });
    return property?.ownerId === user.id;
  }

  return false;
}

/**
 * Check if a user can manage (create/edit/deactivate) other users.
 * Only ADMIN role.
 */
export function canManageUsers(user: SessionUser): boolean {
  return user.role === "ADMIN";
}

/**
 * Check if a user can edit nightly rates and pricing rules.
 * ADMIN and MANAGER roles.
 */
export function canEditRates(user: SessionUser): boolean {
  return user.role === "ADMIN" || user.role === "MANAGER";
}

/**
 * Throws an error if the user does not have one of the required roles.
 */
export function requireRole(
  user: SessionUser | null,
  ...roles: string[]
): asserts user is SessionUser {
  if (!user) {
    throw new Error("Authentication required");
  }
  if (!roles.includes(user.role)) {
    throw new Error(
      `Access denied. Required role: ${roles.join(" or ")}. Current role: ${user.role}`
    );
  }
}
