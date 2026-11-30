export const calloutVariants = ["info", "warning", "danger", "tip"]
export const httpMethods = ["GET", "POST", "PUT", "PATCH", "DELETE"]

export const documentationBlockConfigs = {
  callout: {
    type: "callout",
    propSchema: {
      variant: { default: "info", values: calloutVariants },
      title: { default: "Catatan" },
    },
    content: "inline",
  },
  apiEndpoint: {
    type: "apiEndpoint",
    propSchema: {
      method: { default: "GET", values: httpMethods },
      path: { default: "/api/v1/resource" },
      summary: { default: "" },
      requiresAuth: { default: true },
      requestHeaders: { default: "" },
      requestBody: { default: "" },
      responseBody: { default: "" },
    },
    content: "none",
  },
  mermaid: {
    type: "mermaid",
    propSchema: {
      code: { default: "flowchart TD\n  A[Mulai] --> B[Selesai]" },
      caption: { default: "" },
    },
    content: "none",
  },
}
