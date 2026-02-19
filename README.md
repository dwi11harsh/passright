# Passright

A learning journey where I try to implement a firewall-bypass program to bypass most WAFs using browser automation tool (Playwright).

```
firewall-bypass/
├── src/
│   ├── index.ts              # Main entry point
│   ├── browser.ts            # PassrightBrowser class
│   ├── context.ts            # PassrightContext class
│   └── types.ts              # Shared type definitions
├── test-screenshots/         # Test screenshots of a few bot detection sites after each patch
├── package.json
├── tsconfig.json
├── bun.lock
└── .gitignore
```

## Test Numbers to Cross Reference

- **No Patch** -> 01
- **Name Change to Passright** -> 02
- **Switch Patch** -> 03
- **New Headless Mode Patch** -> 04
