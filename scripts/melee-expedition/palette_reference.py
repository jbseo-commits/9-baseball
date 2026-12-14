"""Expected texture bytes for the game's palette, keeping the source atlas untouched."""
import os
import subprocess
from pathlib import Path
from functools import lru_cache


@lru_cache(maxsize=12)
def reference_bytes(fighter, pixels):
    if fighter == "hero":
        return pixels
    # Use the same table as the stage. Compare full bytes, including alpha,
    # instead of relaxing the check to a silhouette or a colour tolerance.
    script = """
      import { readFileSync } from 'node:fs';
      import { gradeFighterPixels } from './src/melee/stage/fighter-palette.js';
      const bytes = readFileSync(0);
      gradeFighterPixels(process.argv[1], bytes);
      process.stdout.write(bytes);
    """
    root = Path(os.environ.get('MELEE_ROOT', Path(__file__).resolve().parents[2]))
    result = subprocess.run(['node', '--input-type=module', '-e', script, fighter],
                            cwd=root, input=pixels, stdout=subprocess.PIPE, check=True,
                            creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
    assert len(result.stdout) == len(pixels)
    assert result.stdout[3::4] == pixels[3::4]
    return result.stdout
