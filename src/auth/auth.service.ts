import { Injectable } from '@nestjs/common';
import { FileTokenStore } from './token-store/file-token.store';
import { Token } from './token-store/token-store.interface';

@Injectable()
export class AuthService {
  constructor(private fileTokenService: FileTokenStore) {}

  saveToken(token: Token) {
    return this.fileTokenService.save(token);
  }
}
