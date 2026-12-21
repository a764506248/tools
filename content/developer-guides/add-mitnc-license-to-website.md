MITNC-1.0, also called MIT + NO CLAUDE, is a license published by The Shop. It gives broad permissions to eligible recipients and reserves rights against Anthropic and the parties defined in its exclusion clause. This walkthrough shows how a website owner can publish a scoped licensing decision through a license file and a visible notice. The source material was reviewed on December 21, 2026. [Read the project and setup instructions](https://github.com/the-shop/mitnc).

## Choose the original material you want to cover

Write down the scope before editing files. A website can contain your articles, code, guest submissions, stock photographs, fonts and third-party packages. A useful scope statement names the particular material you control. The project instructs adopters to apply MITNC where they hold copyright or have permission to relicense, and to preserve upstream notices. Keep an inventory of those permissions with the release. [Review the adoption notes](https://github.com/the-shop/mitnc#important-notes).

For example, a publisher might cover original articles while retaining the existing licenses attached to its theme, dependencies and contributed images. Put that scope beside the public license link so readers can identify which files the notice covers.

## Download and publish the full license

Open the upstream license, save a local copy and review it before publishing. The text defines the excluded parties, covered uses, redistribution conditions and disclaimer. Keep the complete terms with your licensed work and follow its notice requirements. The repository's setup instructions explain personalizing the copyright line for your own work. [Open the current license text](https://github.com/the-shop/mitnc/blob/main/LICENSE).

Use a separate download filename while reviewing the change. After you have checked the contents and chosen the scope, put the license in the repository and in the site's published assets. A typical static-site arrangement looks like this.

```text
website/
  LICENSE
  public/
    LICENSE.txt
```

Your framework determines which directory becomes public. On a deployed static site, the second file should be reachable at `/LICENSE.txt`. Open that address after deploying and confirm that it shows the full text. A repository file is also useful for people receiving a source checkout or a release archive.

## Add a visible website notice

This example links a clearly scoped article notice to the site's published license file. Replace the publisher, year and scope with your own details after reviewing the complete terms.

```html
<footer>
  <a href="/LICENSE.txt" rel="license">
    Original articles © 2026 Example Studio · MITNC-1.0
  </a>
</footer>
```

Include the notice in the shared layout used by the covered pages. Check one article, the homepage and a narrow screen after deployment. Follow the link from each page and confirm that the same complete license opens. Keep any separate attribution for photographs, fonts or contributed material near the material it describes.

## Describe the license accurately in package metadata

The project's README recommends `SEE LICENSE IN LICENSE` for npm package metadata. Its custom identifier is `LicenseRef-MITNC-1.0`. The SPDX specification defines `LicenseRef-` identifiers for licensing information outside the listed licenses. Use the field supported by your packaging tool, and retain the actual license text in the distributed package. [Project metadata examples](https://github.com/the-shop/mitnc#2-update-package-metadata), [SPDX identifier format](https://spdx.github.io/spdx-spec/v2.3.1/other-licensing-information-detected/).

```json
{
  "license": "SEE LICENSE IN LICENSE"
}
```

The README classifies MITNC as source-available because it excludes a named organization. The Open Source Definition requires equal treatment of persons and groups. Describe your chosen terms with that distinction in mind when writing a project summary or submitting it to a directory. [Open Source Definition](https://opensource.org/osd).

## Add crawler preferences if they fit your site

The MITNC project also provides optional crawler rules. The following example groups three of the named agents. Merge the group into your existing root-level `robots.txt` and retain your intended search-engine and sitemap entries. [Upstream crawler guidance](https://github.com/the-shop/mitnc#4-block-anthropic-crawlers-on-self-hosted-sitesdocs-optional).

```text
User-agent: ClaudeBot
User-agent: Claude-User
User-agent: Claude-SearchBot
Disallow: /
```

Robots rules communicate crawl preferences to cooperating clients. Access restrictions for private material require application-level controls such as authentication. Publish the file as plain text at the root of the hostname whose crawling preferences you want to express. Review each subdomain separately. [Robots Exclusion Protocol](https://www.rfc-editor.org/rfc/rfc9309.html).

## Check the published result

Keep a release record containing the selected scope, copyright holder, license version and publication date. Verify the public license URL, footer link and packaged files against that record. A visible badge helps readers find the terms, while the complete file and scope statement explain the actual decision. Review jurisdiction-specific questions with qualified counsel when you need formal legal advice.

You can read the [Declaude background](/guides/declaude/) and share implementation questions in the [Declaude community](https://declaude.binorytools.com/#comments). The [homepage's MITNC guide link](https://declaude.binorytools.com/) brings website owners back to these steps.
