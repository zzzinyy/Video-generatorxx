import fs from "node:fs";
import path from "node:path";
import { publishToInstagram, uploadVideoToTikTok, uploadVideoToYouTube } from "./socialPublisher";

const SCHEDULE_PATH = path.resolve(process.cwd(), "scheduled-posts.json");

export type SocialPlatform = "youtube" | "instagram" | "tiktok";

export interface ScheduledPostJob {
  id: string;
  mp4Filename: string;
  title: string;
  description: string;
  tags: string[];
  platforms: SocialPlatform[];
  scheduledAtIso: string;
  youtubePrivacy: "public" | "unlisted" | "private";
  tiktokMode: "direct" | "inbox";
  status: "pending" | "processing" | "published" | "failed";
  lastMessage?: string;
  createdAt: string;
}

export function readScheduledPosts(): ScheduledPostJob[] {
  if (!fs.existsSync(SCHEDULE_PATH)) return [];
  try {
    const raw = JSON.parse(fs.readFileSync(SCHEDULE_PATH, "utf8"));
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

export function writeScheduledPosts(jobs: ScheduledPostJob[]): ScheduledPostJob[] {
  fs.writeFileSync(SCHEDULE_PATH, JSON.stringify(jobs, null, 2), "utf8");
  return jobs;
}

export function enqueueScheduledPost(
  input: Omit<ScheduledPostJob, "id" | "status" | "createdAt">
): ScheduledPostJob {
  const jobs = readScheduledPosts();
  const job: ScheduledPostJob = {
    ...input,
    id: `sched_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    status: "pending",
    createdAt: new Date().toISOString(),
  };
  jobs.push(job);
  jobs.sort((a, b) => a.scheduledAtIso.localeCompare(b.scheduledAtIso));
  writeScheduledPosts(jobs);
  return job;
}

export function deleteScheduledPost(id: string): ScheduledPostJob[] {
  const next = readScheduledPosts().filter((j) => j.id !== id);
  return writeScheduledPosts(next);
}

let schedulerRunning = false;

export async function processDueScheduledPosts() {
  if (schedulerRunning) return;
  schedulerRunning = true;
  try {
    const jobs = readScheduledPosts();
    const now = Date.now();
    let changed = false;

    for (const job of jobs) {
      if (job.status !== "pending") continue;
      const targetTime = new Date(job.scheduledAtIso).getTime();
      if (!Number.isFinite(targetTime) || targetTime > now) continue;

      job.status = "processing";
      writeScheduledPosts(jobs);
      changed = true;

      const results: string[] = [];
      const errors: string[] = [];

      for (const platform of job.platforms) {
        try {
          if (platform === "youtube") {
            const yt = await uploadVideoToYouTube({
              mp4Filename: job.mp4Filename,
              title: job.title,
              description: job.description,
              tags: job.tags,
              privacyStatus: job.youtubePrivacy,
            });
            results.push(`YouTube: ${yt.url}`);
          } else if (platform === "instagram") {
            const ig = await publishToInstagram({
              mp4Filename: job.mp4Filename,
              caption: `${job.title}\n\n${job.description}`,
            });
            results.push(`Instagram (${ig.mode}): ${ig.id}`);
          } else if (platform === "tiktok") {
            const tt = await uploadVideoToTikTok({
              mp4Filename: job.mp4Filename,
              title: job.title,
              mode: job.tiktokMode,
            });
            results.push(`TikTok (${tt.mode}): ${tt.publishId}`);
          }
        } catch (err) {
          errors.push(`${platform}: ${err instanceof Error ? err.message : String(err)}`);
        }
      }

      job.status = errors.length === job.platforms.length ? "failed" : "published";
      job.lastMessage = [...results, ...errors].join(" | ");
      writeScheduledPosts(jobs);
    }

    if (changed) {
      writeScheduledPosts(jobs);
    }
  } finally {
    schedulerRunning = false;
  }
}

export function startSchedulerLoop() {
  setInterval(() => {
    processDueScheduledPosts().catch((err) => {
      console.error("Scheduler error:", err);
    });
  }, 30_000);
}
