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
    } catch {
      console.log('error writing file!!!!');
    }
  }
  async load() {
    try {
      const jsonString = await fs.readFile(this.tokenFilePath, 'utf8');

      return JSON.parse(jsonString) as Token;
    } catch {
      console.log('error reading file!!!!');
      return null;
    }
  }
  async clear() {
    try {
      await fs.unlink(this.tokenFilePath);
      console.log(`Successfully deleted ${this.tokenFilePath}`);
    } catch {
      console.error(`Error: The file ${this.tokenFilePath} does not exist.`);
    }
  }

  async exists() {
    try {
      const token = await this.load();
      return token !== null;
    } catch {
      return false;
    }
  }
}
