# Public repository and private content

This repository is intended for application and infrastructure source code.
Scenavio's character designs, stories, media, generated content registries,
signing credentials, and local configuration are kept outside the public commit.

The current application depends on private files in `assets/` and `src/content/`,
which are deliberately ignored. A public checkout is therefore **not currently
buildable** without an independently created, non-sensitive sample content pack
and corresponding safe asset registries. Never copy private files into the
public repository to make it build.

Before any commit, review the complete staged diff and file list, including
documentation, tests, fixtures and scripts. Run a secret scan as well as a
manual content review. `.gitignore` does not remove already tracked files,
prevent forced adds, or erase previous Git history.

Do not commit signing keys, passwords, access tokens, service credentials,
local databases, rendered media, draft stories, character descriptions,
artwork or other private content. Use placeholders for configuration examples.
