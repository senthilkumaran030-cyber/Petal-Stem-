import fs from 'node:fs';
import path from 'node:path';

// Clear stale .next directory before dev/build so Windows OneDrive cloud reparse points
// do not trigger EINVAL: invalid argument, readlink errors.
const nextDir = path.resolve(process.cwd(), '.next');
if (fs.existsSync(nextDir)) {
  fs.rmSync(nextDir, { recursive: true, force: true });
}
