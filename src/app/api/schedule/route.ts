import { NextResponse } from "next/server";
import { exec } from "child_process";
import { promisify } from "util";
import fs from "fs/promises";
import path from "path";

const execAsync = promisify(exec);

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const payload = await req.json();
    
    const tempDir = path.join(process.cwd(), 'tmp');
    try {
      await fs.mkdir(tempDir, { recursive: true });
    } catch (e) {}

    const ts = Date.now();
    const inputPath = path.join(tempDir, `input_${ts}.json`);
    const outputPath = path.join(tempDir, `output_${ts}.json`);
    const scriptPath = path.join(process.cwd(), 'python', 'ga_engine.py');

    await fs.writeFile(inputPath, JSON.stringify(payload));

    const { stdout, stderr } = await execAsync(`python "${scriptPath}" "${inputPath}" "${outputPath}"`);

    const resultRaw = await fs.readFile(outputPath, 'utf-8');
    const result = JSON.parse(resultRaw);

    // Cleanup
    try {
      await fs.unlink(inputPath);
      await fs.unlink(outputPath);
    } catch (e) {}

    return NextResponse.json(result);
  } catch (error) {
    console.error('Error generating schedule:', error);
    return NextResponse.json(
      { error: 'Failed to generate schedule. Make sure Python is installed.' },
      { status: 500 }
    );
  }
}
