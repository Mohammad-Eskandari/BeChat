# Git and release workflow

1. Inspect `git status --short --branch`, branches and tracking, remotes, log, tags, docs, and files. Preserve user changes and existing repository configuration. Fetch remote refs and tags when permitted.
2. Switch to `develop` safely and integrate remote work without rewriting history. Stop the affected operation if a conflict or dirty state threatens existing work.
3. Implement and review changes on `develop`. Use logical Conventional Commits, such as `feat(chat): implement local replies`.
4. Verify acceptance criteria, lint, type checking, unit tests, browser tests, the production build, and security and regression review. Update the version, changelog, and notes. Commit release preparation on `develop`, then push when allowed.
5. After applicable gates pass, merge the tested revision into `main` through the permitted workflow. Compare the resulting tree with the tested tree and rerun checks if content changes.
6. Create an annotated SemVer tag on the stable `main` commit after checking local and remote tags. Push `main` and the tag when allowed, and create a GitHub Release with authenticated tooling if available.
7. Return to `develop` and synchronize when needed. Report actual commits, branch status, pushes, tag and release outcomes, and any unverified checks.

Keep `main` stable. Never force-push, rewrite shared history, discard uncommitted changes, bypass branch protection, or delete existing branches or tags without explicit permission. Keep completed work safely on `develop` if an applicable release gate is blocked.
