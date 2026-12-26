import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

import init from '../../../commands/init';
import { createDir, deleteDir } from '../../test-utils';

jest.mock('child_process', () => ({ execSync: jest.fn() }));

describe('init command', () => {
  let rootDir: string;
  beforeEach(() => {
    rootDir = createDir();
  });

  afterEach(() => {
    deleteDir(rootDir);
    jest.clearAllMocks();
  });

  it('reports a missing config even if the compiler exits successfully', () => {
    expect(() => init({ rootDir, isExtendedConfig: false })).toThrow(/tsconfig.json.*TypeScript/);
  });

  it('accepts the config written by the compiler', () => {
    const configFile = path.join(rootDir, 'tsconfig.json');
    (execSync as jest.Mock).mockImplementationOnce(() => fs.writeFileSync(configFile, '{}'));
    init({ rootDir, isExtendedConfig: false });
    expect(fs.readFileSync(configFile, 'utf8')).toBe('{}');
  });

  it('preserves an existing config without running the compiler', () => {
    const configFile = path.join(rootDir, 'tsconfig.json');
    fs.writeFileSync(configFile, '{}');
    init({ rootDir, isExtendedConfig: false });
    expect(execSync).not.toHaveBeenCalled();
    expect(fs.readFileSync(configFile, 'utf8')).toBe('{}');
  });
});
