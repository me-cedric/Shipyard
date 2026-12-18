# Setup

Setup holds the settings. Each setting has one place, in one of three scopes: This project, This computer and Me. The switch has four sections: Start, This project, This computer and Me. A page that a door opens has a back link to its scope.

## Start

Start is the guided start: each step of the Get started checklist, one question at a time. Skip goes to the next step that is to do. Three doors open the scopes.

## This project

This project holds what the project stores and shares with the team. Four pills open its pages: Details, Agents may do alone, Automation and Extensions. Connections, Tickets and Health of this project open from Details.

The project form holds the name and the logo (the logo shows beside the project name, at the top of the sidebar), the folders of the project, the default recipe, the automation and the project import. Settings that are rarely changed sit under Advanced. The same page restores saved changes (stashes), shows what they hold, and brings a branch that lags behind the server up to date.

- Automation: How many at once has a limit for this computer and for this project. It also has Plan, Build and Review: each limit is the number of runs of the project that may be in that stage at once, and a run waits where it is while its next stage is full. A paused run keeps its place. The switches let the agents push, open a pull request, move a ticket and comment on it with no click. With a switch off, each write of that kind waits for your approval.
- Permissions of a recipe: "Do not ask again for this recipe" on an approval allows exactly the kinds of its effects (for example `transition` and `open_pr`) for the runs of that recipe only. Another kind still waits. The Automation group lists each recipe with a permission: Remove takes one kind away with Save, and the next write of that kind waits for you again. A save never adds a permission. Only Alone on the page of a pull request step does, with your click. A force push always waits for you. The file keeps them under `recipe_writes` in `.shipyard/automation.yaml`. The file is shared: each teammate needs a version of Shipyard that reads `recipe_writes`, else the file is not valid for that teammate and their sync stops.
- Languages: the docs language and the pull request language set the language of the specs, documents and pull request text of the agents. Code and comments stay in English. A change applies to the next agent brief and pull request only.
- Agent review of each pull request: Off, Draft or Post. Draft keeps a review for you to read and post, one for each new head commit. Post adds a comment review by itself and never approves.
- The project theme: when the project sets a theme, it wins over your own theme.

The `docs` list of the project file says which docs follow which code. Each rule has `code` (path patterns) and `feeds` (doc folders or paths), and an optional `name`. Without the list, the specs feed the other doc folders.

```yaml
docs:
  - name: crates
    code: ["crates/*/Cargo.toml"]
    feeds: [models]
```

### Connections

Connections links the project to its issue tracker and its code host: Jira, GitHub, GitLab, Azure DevOps and Linear. Click Add, choose the product, then paste a token. The app opens the page that makes the token. A test runs when you save. A token goes to the keychain of your computer. The app never shows it again.

GitLab tools: sign in to GitLab with the browser. The GitLab tools switch then adds the GitLab MCP server of that code host for the assistant. It uses the same sign-in and no other token. A connection that signed in before shows Sign in again once. The server needs GitLab 18.3 or later and access to MCP for your group or instance.

Device sign-in (Setup / Computer, Security): a code host that has a token shows Signed in, with the account when the host gives it. Use another account runs the browser sign-in again and replaces the token. Sign out asks first, then removes the token of that code host from this computer. Without a token the row shows Sign in.

### Tickets

Tickets sets which issue tracker connection and which scope give the tickets of the project.

### Extensions

Extensions holds the catalog, the plugins and the child projects.

- Catalog: ready-made parts. Click Deploy to add one to the project.
- Plugins: a plugin is a .zip file. The app reads it as data and lists each file and each setting. It writes only the items that you accept. Click Settings on an installed plugin to fill its settings in a form, then save: the files that the new values change show in the review. To write a plugin, click New plugin (it copies a sample and opens it as a project), edit it, click Try in this project to see the review of a folder, and click Package to make the .zip. A fault in manifest.json shows with its line; click it to open that line. A plugin can add skills, rules, themes and languages, and can use {{config.<key>}} in text files. A theme goes to the theme library of this computer (see Theming).
- Child projects: other projects that take the same rules. Clone a child, then click Deploy. The app makes a branch and a commit in the clone. It never pushes.

### Health of this project

Health of this project lists the problems of the project. Each problem has one button that fixes it. Inspect shows the branch and the changes of a linked project.

Fix all with an agent makes one feature in Flow with the findings in its Brief, and starts one run with the budget of the recipe. With no budget, the button is off. The ticket of the fix has the label `health-fix`. The run passes the same review and the same approvals as any other feature, and Stop ends it. The findings about the tools of this computer are not in the fix.

## This computer

This computer holds what this machine stores: the AI tools, the model providers, the MCP servers, the certificates and the permissions of the system with Replay the tour (see Getting started, Permissions). Three pills open its pages: AI tools and connections, Models and rules and Health. Share Shipyard with other tools and Logs and feedback open from rows. An AI tool whose sign-in Shipyard cannot check says Not checked on the two pages.

- MCP servers: the tools that agents can call. They are grouped by category. Click Add the recommended set to turn on the servers that suit the project. Click Test on a server, or Test all, to see if each one works and how many tools it gives. Each server has an Allow list: All tools, Read only (the tools that the server marks as read only, else none) or Custom, where you tick the tools. A tool that is not on the list is hidden from the agents and refused when called.
- Custom MCP server: choose Custom in Add, or paste the JSON (`mcpServers`) of a server in Paste JSON. A secret value goes to the keychain, not to a file. A secret in the arguments is refused: move it to the variables.

### Agents and rules

Agents and rules holds the AI tools, the model providers, and the rules and the skills of the agents.

1. Click Install the contract to write the agent rules into the project.
2. Under Objectives, pick what you want: for example Code quality or Specs first. Click Apply. The app turns on the skills that suit the project.
3. Under External skills, each source shows its state: Current, Update ready, Edited or Not in this project. A source that you installed for yourself (your skill folders or an agent plugin) and that the project does not hold shows On your computer: Install adds it to the project for the team. Click Refresh external skills to take the updates. Click Reinstall to put back the original files of one source.

The app keeps each file that a person changed, unless you reinstall.

Agent roles show the description and the model of each role: Strong, Standard or Fast. A change of a bundled role that has no project file writes the project file of that role.

### AI tools

The list shows each coding tool that the app knows: Claude Code, Codex, GitHub Copilot, OpenCode and Gemini CLI (the `agy` program counts as Gemini CLI). Each row shows the name, the version, the state and one action.

- Signed in: the tool is ready. The row has no action.
- Signed out: click Sign in. The terminal drawer opens and runs the login of the tool. Finish in the browser. The state changes when the login ends. For Codex, click Use a code instead to sign in with a code.
- Not checked: Copilot, OpenCode and Gemini CLI have no status command that the app can read. Click Sign in. When a run of one of these tools fails because it is not signed in, the row shows Signed out.
- Not installed: click Install.

The app asks the tool for its state and never reads its token files or its keychain entries.

### AI providers

Under the tools, one row lists each provider.

- OpenRouter: click Sign in. The browser opens. Approve there, and the app stores the key in the keychain. Click Cancel to stop the wait. The wait ends after 10 minutes.
- Ollama, LM Studio, vLLM and LiteLLM: the app looks on this machine only. A runtime that answers shows a row with Add. Add makes a provider with no key.
- OpenAI, Anthropic, Mistral, Google AI Studio and Azure OpenAI: click Get a key to open the key page of the provider. Click Paste key, paste the key and click Save (or press Enter). The app tests the key first. A key that fails is not stored, and the row shows the reason and what to do. Azure OpenAI also asks for the address of your resource.

A key goes to the keychain only. It never goes to a file, a log or an address.

### Outside agents

Shipyard can serve its tools to an agent that you start yourself. Turn the server on, choose the tool groups, then look at Agent tools. It lists Claude Code, Codex, Gemini and VS Code when it finds them, each as Wired, Out of date or Not wired. Click Wire to see the file as it would be written. The file changes only when you click Write the file, and the rest of the file stays. After you change the port, a wired tool shows Out of date: click Update. The Allow list has two presets, All tools and Read only, and you can pick tools one by one. The skills of the project are MCP prompts and the files of the project are MCP resources, while Read files is on.

### Health of this computer

Health of this computer lists the problems of the tools on this machine. Each problem has one button that fixes it. The Health item of the account menu opens the scope of the worst finding.

### Logs and feedback

Logs and feedback shows the logs of the app. Open in mail opens your mail app with your feedback.

Attach a file shows the file in the file manager, beside the text of your feedback. Shipyard sends nothing.

## Me

Me holds your own settings. They apply in every project.

- Theme: Light, Dark, OLED, System, "System, OLED when dark" or a theme that you imported. Theme files imports a theme with a preview, and exports the current theme; see the Theming page.
- Density, contrast, text size and role. Reset look puts back the theme, the density, the contrast, the text size and the accent.
- Language: English, French, German, Spanish or a language that you imported. Language files imports a language file: Shipyard lists each fault, or shows how many texts it translates before Add. Export English writes every text in English, as the start of a new language: change the code, the name and the texts. A text that a language file does not translate shows in English, and Mark untranslated text shows each one with a mark.
- Motion: As the system or Reduce. The system setting or Reduce stops every animation.
- Focus ring: With the keyboard or Always, 2 or 3 px wide. A preview beside them shows the choice at once.
- The menu bar item: on or off.
- A role with no access to the settings of the project gets the permissions of the system and Replay the tour here.

Notifications: each source has its own switch, on by default. The sources are a question, an approval, a run that needs you, a failed sync, an update, a moved remote branch, a run that ends, the checks of your pull requests, a failed scan that you did not start, and an agent review draft that is ready to post. A switch that is off stops the entry in News and the system notice. The system shows a notice while the window is in the background.

Budget notice: a notification shows when a budget reaches Warn at. The switch Sound turns the sound of a system notice on or off. The Release channel is Stable or Preview: Preview also considers the pre-releases of the same release address.

Sign out is beside your name and at the end of the account menu. After you confirm, it removes the sign-in of the code host and of the issue tracker from this computer. The sign-in of an AI tool or of OpenRouter stays.

At the first launch, and each time a permission is missing, a card "Shipyard needs N permissions" lists the missing permissions with Allow, Later and Allow all.

### Role views

Role views is at `/setup/role-views`. All role views on the page of the panels of Today opens it. It shows one card for each role: the page that the role starts on (Starts on Flow, for example) and the places that the role sees. A place that the role does not see is struck through. The card of your role has the tag My view, and the viewer role is named I only look. The button Rights of each role opens Crew / Rights, where the rights are set. The cards are the same in every project that has the same rights.

### Look and layout

Look and layout holds the fonts, the side of the bar and of the drawers, the accent colour, the date format and your picture.

Change beside the data folder moves the data to the folder that you pick, after you confirm, then restarts Shipyard. The switch Portable mode writes or removes the `portable` marker next to the app. The data moves at the next start, before Shipyard opens its files. If the copy fails, Shipyard keeps the old folder.

## Add a kind of ticket

Setup / Tickets has Add after the kinds. Type the kind, pick the kind that holds it, and click Add. The kind must exist as a type in the issue tracker, or Add refuses it. The hierarchy then shows the kind under its parent.
