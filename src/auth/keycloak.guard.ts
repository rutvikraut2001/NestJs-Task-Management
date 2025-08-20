import { CanActivate } from '@nestjs/common';
import { ExecutionContext } from '@nestjs/common/interfaces/features/execution-context.interface';
import {
  KeycloakConnectOptions,
  KeycloakService,
} from 'keycloak-connect-nestjs';

export class KeycloakGuard implements CanActivate {
  constructor(private readonly keycloakService: KeycloakService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {}
}
