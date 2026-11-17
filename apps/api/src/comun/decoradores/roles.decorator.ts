import { SetMetadata } from '@nestjs/common';
import type { Rol } from '@prisma/client';

export const CLAVE_ROLES = 'rolesPermitidos';

/** Restringe un endpoint a los roles indicados. */
export const Roles = (...roles: Rol[]) => SetMetadata(CLAVE_ROLES, roles);
