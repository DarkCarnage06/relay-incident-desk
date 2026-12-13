import { openIncident, reviseIncident } from "./domain.js";

export function examples(now = Date.now()) {
  const ago = (minutes) => new Date(now - minutes * 60000);
  function sample(
    number,
    title,
    service,
    priority,
    owner,
    description,
    age,
    updates = [],
  ) {
    let item = openIncident(
      { title, service, priority, owner, description },
      ago(age),
      "INC-" + number,
    );
    for (const [minutes, status, note] of updates) {
      item = reviseIncident(
        item,
        { status, note, version: item.version },
        ago(minutes),
      );
    }
    return item;
  }
  return [
    sample(
      1048,
      "Elevated checkout failures",
      "Payments",
      "P1",
      "Maya Patel",
      "Customers are seeing timeouts at checkout. Payment failures rose from 0.4% to 12% after the latest release.",
      42,
      [
        [
          24,
          "Investigating",
          "Failures are concentrated on card payments. Wallet transactions are unaffected.",
        ],
        [
          3,
          "Identified",
          "Traced the timeouts to the new gateway adapter. A rollback is in progress.",
        ],
      ],
    ),
    sample(
      1047,
      "Delayed password reset emails",
      "Notifications",
      "P2",
      "Ethan Brooks",
      "Password reset messages are arriving up to 15 minutes late. The mail queue is growing.",
      56,
      [
        [
          11,
          "Monitoring",
          "Added two workers. Queue depth has fallen from 840 to 120 messages.",
        ],
      ],
    ),
    sample(
      1046,
      "Intermittent API timeouts",
      "API Gateway",
      "P2",
      "Sofia Chen",
      "Some requests to the orders endpoint exceed the five-second timeout. Retries are succeeding.",
      28,
    ),
    sample(
      1045,
      "Search results lag behind updates",
      "Search",
      "P3",
      "Unassigned",
      "New products take several minutes to appear in search results after publication.",
      67,
    ),
    sample(
      1044,
      "Session refresh loop on mobile",
      "Authentication",
      "P2",
      "Noah Singh",
      "Returning mobile users occasionally see the sign-in screen twice after a session expires.",
      144,
      [
        [
          93,
          "Identified",
          "The mobile client is reusing expired session data. Testing a cache fix.",
        ],
      ],
    ),
    sample(
      1043,
      "Slow attachment uploads",
      "Storage",
      "P3",
      "Alex Morgan",
      "Files larger than 10 MB take longer than usual to upload in the support portal.",
      235,
      [
        [
          187,
          "Monitoring",
          "Traffic has moved to the standby bucket. Watching upload latency.",
        ],
      ],
    ),
    sample(
      1042,
      "Missing invoice receipts",
      "Notifications",
      "P3",
      "Maya Patel",
      "Receipts were missing from some confirmation emails.",
      1600,
      [[1250, "Resolved", "Replayed affected messages and verified delivery."]],
    ),
    sample(
      1041,
      "Duplicate product listings",
      "Search",
      "P4",
      "Sofia Chen",
      "Product variants appeared twice in filtered results.",
      2420,
      [
        [
          2220,
          "Resolved",
          "Rebuilt the affected index and verified unique product IDs.",
        ],
      ],
    ),
    sample(
      1040,
      "Sign-in callback errors",
      "Authentication",
      "P2",
      "Ethan Brooks",
      "The sign-in callback failed for a subset of users.",
      4680,
      [
        [
          4560,
          "Resolved",
          "Restored the last working configuration. Successful logins are back to baseline.",
        ],
      ],
    ),
  ];
}
