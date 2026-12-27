import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import path from 'path';

describe('README.md registry markers', () => {
  it('should contain registry markers around block identifier list', () => {
    // Get the path to the project's root
    const projectRoot = path.resolve(__dirname, '../../..');
    const readmePath = path.resolve(projectRoot, 'README.md');
    const readmeContent = readFileSync(readmePath, 'utf-8');

    // Check that registry markers exist
    expect(readmeContent).toContain('<!-- registry:start -->');
    expect(readmeContent).toContain('<!-- registry:end -->');

    // Ensure markers are in the correct order
    const registryStartPos = readmeContent.indexOf('<!-- registry:start -->');
    const registryEndPos = readmeContent.indexOf('<!-- registry:end -->');

    // Verify markers are present, appear in correct order, and wrap the identifier list
    expect(registryStartPos).toBeGreaterThanOrEqual(0);
    expect(registryEndPos).toBeGreaterThan(registryStartPos);
    const enclosed = readmeContent.slice(registryStartPos, registryEndPos);

    expect(enclosed.match(/`[a-z][a-z-]*`/g)?.length ?? 0).toBeGreaterThan(0);
  });
});
