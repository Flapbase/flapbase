# Multi-Company Overlays & Upstream Updates

Development partners frequently build an industry application for Company A and adapt it for Company B, C, and D without losing the ability to ship shared improvements back to every client.

Flapbase models multi-company deployments in four explicit layers:

```text
Core Platform
  -> Common Package
    -> Industry Pack
      -> Company A / Company B Overlay (flapbase/overlay.json)
```

## Cloning & Diffing

```sh
# Clone an industry workspace for Company B with overlay tracking
flap clone --from examples/purchase-approval --to ./company-b --company "Company B Corp"

# Inspect company modifications, safe upstream updates, and conflicts
flap overlay --dir ./company-b --upstream examples/purchase-approval

# Structural diff between baseline and customized workspace
flap diff --baseline examples/purchase-approval --current ./company-b
```

Every clone automatically runs the workspace's declarative business scenarios to verify that company-specific thresholds and branding overrides remain valid.
