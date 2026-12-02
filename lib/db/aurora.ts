// Backup connection: Amazon Aurora PostgreSQL with RDS IAM auth.
// This is how RecipeGuru first connected (Vercel Marketplace AWS integration,
// following Vercel's "Connect Next.js to Amazon Aurora PostgreSQL" guide).
// The app now runs on Neon. Set DB_PROVIDER=aurora to use this path again;
// it needs PGHOST, PGPORT, PGUSER, AWS_REGION and AWS_ROLE_ARN.
import { awsCredentialsProvider } from "@vercel/functions/oidc";
import { Signer } from "@aws-sdk/rds-signer";
import { Pool } from "pg";

import { requireEnv } from "./env";

export function createAuroraPool() {
  const pgHost = requireEnv("PGHOST");
  const pgPort = Number(requireEnv("PGPORT"));
  const pgUser = requireEnv("PGUSER");
  const awsRegion = requireEnv("AWS_REGION");
  const awsRoleArn = requireEnv("AWS_ROLE_ARN");
  const database = process.env.PGDATABASE || "postgres";

  const signer = new Signer({
    hostname: pgHost,
    port: pgPort,
    username: pgUser,
    region: awsRegion,
    credentials: awsCredentialsProvider({
      roleArn: awsRoleArn,
      clientConfig: { region: awsRegion },
    }),
  });

  const pool = new Pool({
    host: pgHost,
    user: pgUser,
    database,
    // The auth token value can be cached for up to 15 minutes (900 seconds) if desired.
    password: () => signer.getAuthToken(),
    port: pgPort,
    // Recommended to switch to `true` in production.
    // See <https://docs.aws.amazon.com/lambda/latest/dg/services-rds.html#rds-lambda-certificates>
    ssl: { rejectUnauthorized: false },
    max: 20,
  });

  return { pool, host: pgHost, database };
}
