import type { AppConfig } from "@/types/detection";

export const DEFAULT_ROBOFLOW_API_URL = "https://serverless.roboflow.com";
export const DEFAULT_ROBOFLOW_WORKSPACE = "niharikas-workspace-9hhj2";
export const DEFAULT_ROBOFLOW_WORKFLOW = "laboratory-vgds4";

export interface RoboflowServerConfig {
  apiKey: string;
  apiUrl: string;
  workspace: string;
  workflow: string;
  endpointUrl: string;
}

function readEnv(...names: string[]): string {
  for (const name of names) {
    const value = process.env[name];
    if (value && value.trim()) {
      return value.trim();
    }
  }
  return "";
}

/**
 * Reads Roboflow server-side configuration from environment variables.
 * NEVER import this module into client components.
 */
export function getRoboflowServerConfig(): RoboflowServerConfig {
  const apiKey = readEnv("ROBOFLOW_API_KEY", "roboflow_api_key");
  const apiUrl = (
    readEnv("ROBOFLOW_API_URL", "roboflow_api_url") || DEFAULT_ROBOFLOW_API_URL
  ).replace(/\/+$/, "");

  const workspace =
    readEnv("ROBOFLOW_WORKSPACE", "roboflow_workspace") || DEFAULT_ROBOFLOW_WORKSPACE;

  const workflow =
    readEnv(
      "ROBOFLOW_WORKFLOW",
      "ROBOFLOW_WORKFLOW_ID",
      "roboflow_workflow",
      "roboflow_workflow_id"
    ) || DEFAULT_ROBOFLOW_WORKFLOW;

  const customWorkflowUrl = readEnv("ROBOFLOW_WORKFLOW_URL", "roboflow_workflow_url");
  const endpointUrl =
    customWorkflowUrl ||
    `${apiUrl}/${encodeURIComponent(workspace)}/workflows/${encodeURIComponent(workflow)}`;

  return {
    apiKey,
    apiUrl,
    workspace,
    workflow,
    endpointUrl,
  };
}

/**
 * Returns non-sensitive connection metadata safe to expose to the client UI.
 */
export function getPublicAppConfig(): AppConfig {
  const cfg = getRoboflowServerConfig();
  const hasApiKey = Boolean(cfg.apiKey);
  const hasWorkflow = Boolean(cfg.workspace && cfg.workflow);

  if (!hasApiKey) {
    return {
      configured: false,
      hasApiKey: false,
      apiUrl: cfg.apiUrl,
      workspace: cfg.workspace,
      workflow: cfg.workflow,
      mode: "unconfigured",
      status: "missing_key",
      message:
        "ROBOFLOW_API_KEY is not configured. Add it to your .env file (or Vercel Environment Variables) to enable real inference.",
    };
  }

  if (!hasWorkflow) {
    return {
      configured: false,
      hasApiKey: true,
      apiUrl: cfg.apiUrl,
      workspace: cfg.workspace,
      workflow: cfg.workflow,
      mode: "unconfigured",
      status: "missing_workflow",
      message:
        "Roboflow workspace or workflow ID is missing. Check ROBOFLOW_WORKSPACE and ROBOFLOW_WORKFLOW.",
    };
  }

  return {
    configured: true,
    hasApiKey: true,
    apiUrl: cfg.apiUrl,
    workspace: cfg.workspace,
    workflow: cfg.workflow,
    mode: "workflow",
    status: "ready",
    message: `Connected to Roboflow workflow ${cfg.workspace}/${cfg.workflow}.`,
  };
}

export interface RoboflowWorkflowRequestOptions {
  base64Image: string;
  config: RoboflowServerConfig;
  useCache?: boolean;
  timeoutMs?: number;
}

/**
 * Sends a base64 image to the configured Roboflow Serverless Workflow endpoint
 * using Authorization: Bearer authentication.
 */
export async function invokeRoboflowWorkflow({
  base64Image,
  config,
  useCache = true,
  timeoutMs = 45000,
}: RoboflowWorkflowRequestOptions): Promise<{
  ok: boolean;
  status: number;
  data: unknown;
  latencyMs: number;
}> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const startedAt = Date.now();

  try {
    const response = await fetch(config.endpointUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        inputs: {
          image: {
            type: "base64",
            value: base64Image,
          },
        },
        use_cache: useCache,
      }),
      signal: controller.signal,
      cache: "no-store",
    });

    const rawText = await response.text();
    let parsed: unknown = rawText;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      // keep raw text for error reporting
    }

    return {
      ok: response.ok,
      status: response.status,
      data: parsed,
      latencyMs: Date.now() - startedAt,
    };
  } finally {
    clearTimeout(timer);
  }
}
