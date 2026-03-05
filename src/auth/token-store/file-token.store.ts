import { Injectable } from '@nestjs/common';
import { ITokenStore, Token } from './token-store.interface';
import * as fs from 'fs/promises';

@Injectable()
export class FileTokenStore implements ITokenStore {
  private readonly tokenFilePath = 'tokens.json';

  async save(tokens: Token) {
    const data = JSON.stringify(tokens, null, 2);

    try {
      await fs.writeFile(this.tokenFilePath, data);
    } catch (error) {
      console.log('error writing file!!!!', error);
    }
  }
  async load() {
    try {
      const jsonString = await fs.readFile(this.tokenFilePath, 'utf8');

      return JSON.parse(jsonString) as Token;
    } catch (error) {
      if (error.code === 'ENOENT') {
        return null;
      }
      // Any other error (permissions, corrupt JSON, etc.) is unexpected
      console.log('Unexpected error reading token file', error);
      return null;
    }
  }
  async clear() {
    try {
      await fs.unlink(this.tokenFilePath);
      console.log(`Successfully deleted ${this.tokenFilePath}`);
    } catch (error) {
      console.error(
        `Error: The file ${this.tokenFilePath} does not exist.`,
        error,
      );
    }
  }

  async exists() {
    try {
      const token = await this.load();
      return token !== null;
    } catch (error) {
      console.error('Error checking if token exists:', error);
      return false;
    }
  }
}
