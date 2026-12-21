**Declaude** is being used as a call to leave Claude, cancel a subscription, or move an AI workflow to another provider. The phrase **time to declaude** appeared in the December 2026 backlash to Anthropic's announcement about restricting LLM pretraining assistance. This guide explains the event, gives the official cancellation routes, and shows how to evaluate a replacement against the work you already do.

I checked the announcement, billing documentation and the two domains circulating with this keyword on December 21, 2026. The domains serve different purposes, which matters when choosing a search result.

## What does time to declaude mean?

In coverage of the December 19 reaction, “time to declaude” describes a decision to move away from Claude. OfficeChai attributes the phrase to a Yann LeCun post dated December 19 and reports users discussing cancellation and changing tools. The linked report includes the original X post. [Read the reporting and source post](https://officechai.com/ai/declaude-anthropic/).

The same word also appears as a product name. When I opened **declaude.org**, its page offered to rewrite AI-generated text into plain prose. Its current homepage is useful evidence for understanding that particular search result. [Check Declaude by Stylometrics](https://declaude.org/).

**DumpClaude.com** presents a cancellation campaign and a ledger of participant submissions. Its page labels the cancellations as self-reported and the annual dollar amount as an estimate. Those figures describe what that site collects. Recording a cancellation there is a separate action from managing a paid subscription through its billing provider. [View the campaign's description](https://dumpclaude.com/).

## What did Anthropic announce on December 18?

Anthropic published “Expanding our safeguards on AI research” on December 18, 2026. It says restrictions on LLM pretraining assistance will begin with its next Opus model. The stated scope includes training data, tokenizers, architectures, optimizers and scaling. The announcement also describes training changes intended to slow improvements in some AI research capabilities, and explains its safety rationale. [Read Anthropic's announcement](https://www.anthropic.com/news/expanding-safeguards-ai-research).

The post identifies general coding and work on other kinds of machine-learning models as continuing uses. It acknowledges possible false positives, describes visible fallback to an earlier model, and says its internal research models have different limits. Check the announcement against the specific task and product you use when evaluating how the change affects your work. [Review the policy scope](https://www.anthropic.com/news/expanding-safeguards-ai-research).

## How to cancel a Claude subscription

Find the service that bills you, then follow its cancellation route. Anthropic's instructions cover Pro, Max and Ultra subscriptions. [Official cancellation instructions](https://support.claude.com/en/articles/8325617-cancel-your-pro-max-or-ultra-subscription).

| Where you subscribed | Cancellation route |
| --- | --- |
| Claude website or Desktop | Open your account menu, choose Settings, open Billing and select Cancel. Complete the confirmation prompts. |
| Claude through Apple's App Store | In the Claude iOS app, open Billing and Manage subscription. You can also use Apple's subscription settings. |
| Claude through Google Play | In the Claude Android app, open Billing and Manage subscriptions, then complete the Google Play cancellation. |

Anthropic says to cancel at least 24 hours before the next billing date. Paid access continues until the current billing period ends. Review the confirmation and effective date. Its help page also explains how cancellation affects purchased usage credits. [Check the current billing rules](https://support.claude.com/en/articles/8325617-cancel-your-pro-max-or-ultra-subscription).

Keep the confirmation with your billing records. If the expected control is missing, check the account and original purchase channel against the receipt, then use the provider's support route.

## Export the material your next workflow needs

Claude's official export route for individual accounts is Settings, Privacy, Export data in the web app or Desktop. The service emails a download link. The documentation says the link expires after 24 hours and requires an authenticated account to download. Original uploaded files are excluded, and artifacts appear as links. Save any original documents and other material you need alongside the archive. [Official data export instructions](https://support.claude.com/en/articles/9450526-export-your-claude-data).

Build a small inventory before choosing an import destination. List project instructions, reusable prompts, reference documents, expected response formats and integrations. For each item, record its source, local backup location and intended destination. Open a few representative records from the saved archive to confirm the material you depend on is available.

## Which Claude alternatives should you evaluate?

Choose a replacement by the task it must complete. For a developer workflow producing JSON, the following official documentation gives concrete features to investigate.

| Option | Documented capability | Check with your own task |
| --- | --- | --- |
| OpenAI API | Structured Outputs with a supplied JSON Schema | Supported schema features, incomplete responses, error handling and the receiving application's validation |
| Gemini API | Schema-based structured output | Your required properties, nested structures and SDK integration |
| Ollama on a local machine | Structured output using a schema | Model behavior, available memory, response time and local integration |

These entries are starting points for comparison. Record the exact product, model and settings used for each trial. [OpenAI documentation](https://developers.openai.com/api/docs/guides/structured-outputs) · [Gemini documentation](https://aistudio.google.com/docs/structured-output) · [Ollama documentation](https://docs.ollama.com/capabilities/structured-outputs).

Use three representative tasks and one deliberately awkward input. Keep the input, expected answer and acceptance conditions together. For code changes, run the application's existing checks. For extraction, compare field values against the source text. Record observed results and actual usage alongside the provider's current terms and billing information.

## Keep a portable JSON workflow note

The following synthetic note makes a JSON-output task easier to repeat across products. It describes an application acceptance check and can be inspected independently of any model account.

```json
{
  "task": "extract a support ticket",
  "input": "Case 0042 needs a reply by Friday.",
  "expected": {
    "ticket_id": "0042",
    "needs_reply": true
  },
  "checks": [
    "ticket_id preserves its leading zeros",
    "needs_reply is a boolean",
    "output passes the application schema"
  ]
}
```

Paste this note into the [JSON Viewer](/tools/json-viewer/#work) and expand `expected`. Check that `ticket_id` is the string `0042` and `needs_reply` is a boolean. Keep a copy of the actual output from each trial, then use [JSON Diff](/tools/json-diff/) to compare its fields with the expected object. The [JSON Validator](/tools/json-validator/) checks syntax. Your application schema and task-specific checks establish whether the resulting values are acceptable.

If you encounter valid JSON with the wrong fields, the existing [JSON repair and schema validation guide](/guides/json-repair-vs-schema-validation/) explains the validation stages. If your workflow includes MCP servers, use the [client configuration guide](/guides/mcp-config-validator-client-formats/) when moving the configuration to another supported client. Preserve the same acceptance conditions while checking each client's format.

## Questions readers ask

### Where do I complete cancellation?

Use the billing service attached to your subscription. Claude's official help page links the web, Apple and Google routes in the cancellation section above.

### How should I interpret a cancellation counter?

Read its collection method and labels. DumpClaude describes participant reports and estimated annual amounts. Assess the scope of those records before using a counter to describe the event.

### What should I carry to a new assistant?

Start with the instructions, source documents and expected results needed for your next task. Keep a local inventory, check the destination's supported import format, and rerun the same acceptance checks after transferring the material.
