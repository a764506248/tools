A remaining `claude` command can come from another installation, a shell alias or an editor's own environment. I begin with two questions when diagnosing the result. Which command does this shell resolve, and which installation method owns that location? Answering both makes the next removal step specific.

Anthropic's setup documentation describes native, Homebrew, npm, WinGet and Linux package installations. Its troubleshooting page also covers conflicting copies. The checks below combine those references with an isolated demonstration of shell search order. [Official setup reference](https://code.claude.com/docs/en/setup#uninstall-claude-code) · [Conflicting installation checks](https://code.claude.com/docs/en/troubleshoot-install#check-for-conflicting-installations).

## List the commands your terminal can resolve

In a Bash or Zsh terminal, inspect the command's type and matching locations.

```sh
type -a claude
which -a claude
```

In PowerShell, inspect the available command records and executable locations.

```powershell
Get-Command claude -All
where.exe claude
```

Read the output before changing files. A shell function or alias is controlled by shell configuration. An executable path gives you a location to compare with a package record. Keep the command, shell and returned locations together in your diagnostic notes.

## Reproduce PATH ordering with temporary commands

I checked the ordering behavior using two synthetic commands in temporary directories. This Python example builds the fixture and asks Bash to list both matches. The output labels show which directory appears first.

```python
import os
import pathlib
import subprocess
import tempfile

with tempfile.TemporaryDirectory() as directory:
    root = pathlib.Path(directory)
    first = root / "first"
    second = root / "second"
    for folder in (first, second):
        folder.mkdir()
        executable = folder / "claude"
        executable.write_text("#!/bin/sh\nexit 0\n")
        executable.chmod(0o700)
    environment = dict(os.environ)
    environment["PATH"] = os.pathsep.join((str(first), str(second)))
    result = subprocess.run(
        ["/bin/bash", "--noprofile", "--norc", "-c", "type -a claude"],
        env=environment, text=True, capture_output=True, check=True
    )
    assert result.stdout.index(str(first)) < result.stdout.index(str(second))
    print("Temporary PATH ordering check passed")
```

The fixture establishes a shell behavior that can explain a remaining command. To apply the explanation to your machine, compare the real resolution output with the package and file locations you recorded.

## Match a remaining path to its installer

The official diagnostics identify `~/.local/bin/claude` as the native command on macOS and Linux, with installed versions under `~/.local/share/claude`. They also describe older local npm installations and a global npm package check. On Windows, the native location is under the user's `.local\bin` directory. [Read the location checks](https://code.claude.com/docs/en/troubleshoot-install#check-for-conflicting-installations).

For a package-manager installation, check the installed package or cask name before choosing its removal command. Homebrew has stable and latest casks. WinGet and npm have their own package records. The [Declaude uninstall checklist](https://declaude.binorytools.com/#uninstall) lists the corresponding documented commands.

An editor terminal can inherit an environment from the editor process. Compare it with a newly opened standalone terminal and record both results. A different result helps identify which application environment needs further inspection.

## Check editor integrations and saved configuration

A terminal command and an editor integration are separate installation surfaces. Anthropic's documentation notes that the VS Code extension includes a private CLI copy for its panel. Its setup page also explains that integrations can recreate shared configuration directories when used. [Editor and installation documentation](https://code.claude.com/docs/en/troubleshoot-install#check-for-conflicting-installations) · [Configuration removal details](https://code.claude.com/docs/en/setup#remove-configuration-files).

Inventory configuration and session material you want to retain before choosing any cleanup operation. If you are moving MCP configuration to another client, use the [client-format guide](/guides/mcp-config-validator-client-formats/) to inspect the destination wrapper and field types.

Finally, repeat the same resolution commands in the intended terminal. Record the result alongside the package action you took. Subscription changes can be tracked through the [billing checklist](https://declaude.binorytools.com/#cancel), and the [community discussion](https://declaude.binorytools.com/#discussion) provides a place to describe a specific remaining path or error.
