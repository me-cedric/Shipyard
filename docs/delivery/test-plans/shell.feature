Feature: shell

  @spec:shell#REQ-001
  Scenario: Sidebar: Open a space
    Given the sidebar is open
    When the person selects Plan
    Then the main area shows Plan
    And the Plan entry shows as current

  @spec:shell#REQ-001
  Scenario: Sidebar: Collapsed rail
    Given the rail is open
    When the person activates "Hide sidebar" in the top row
    Then the rail is 72 px wide and shows icons only
    And the project switch and the account row keep their spoken names

  @spec:shell#REQ-001
  Scenario: Sidebar: Switch the project
    Given two projects are known
    When the person opens the project switch at the top of the rail and selects the other project
    Then the app opens that project

  @spec:shell#REQ-002
  Scenario: Main area and inspector: Toggle inspector
    Given a view with a selected item
    When the person closes the inspector
    Then the main area keeps its scroll position and selection

  @spec:shell#REQ-003
  Scenario: Home views: Open Home
    Given the person opens Home
    When Home renders
    Then the tabs are Today and Projects
    And Today is open

  @spec:shell#REQ-004
  Scenario: Inbox content: Approve a pull request write
    Given the switch `pull_request` is off and a run is ready to open a pull request
    When the run asks for the write
    Then the Inbox shows an approval
    And one click on it sends the write

  @spec:shell#REQ-004
  Scenario: Inbox content: Answer a question
    Given an agent asked a question
    When the person opens the Inbox
    Then the question shows as a card with its options

  @spec:shell#REQ-005
  Scenario: Command palette: Jump to a ref
    Given the Ask bar has the focus
    When the person types a ref such as `wi:KEY-1`
    Then the Ask bar lists the matching entity
    And Enter opens it

  @spec:shell#REQ-005
  Scenario: Command palette: Run an action
    Given the Ask bar has the focus
    When the person types the name of an action and presses Enter
    Then the action runs and the list closes

  @spec:shell#REQ-006
  Scenario: Inspector and backlinks: Follow a backlink
    Given the inspector shows a spec requirement with two backlinks
    When the person activates a backlink
    Then the inspector shows the linked entity

  @spec:shell#REQ-021
  Scenario: Top row and sync mark: No bars
    Given a project is open
    When the shell renders
    Then the shell shows no top bar and no status bar
    And the page area starts with the rail toggle, Back, Forward, the Ask bar, the sync mark, and the Assistant and Terminal buttons

  @spec:shell#REQ-021
  Scenario: Top row and sync mark: Assistant and terminal from any page
    Given a project is open
    When the person clicks Assistant or Terminal in the top row
    Then the assistant panel or the terminal opens on the same page

  @spec:shell#REQ-021
  Scenario: Top row and sync mark: Sync from the sync mark
    Given a project is open
    When the person opens the sync mark and activates Sync
    Then the app starts one sync
    And the action shows its running state

  @spec:shell#REQ-021
  Scenario: Top row and sync mark: What waits
    Given five changed files and two commits ahead
    When the person opens the sync mark
    Then the card shows the count 5 as a link to Code / Now
    And Sync shows 2 ahead

  @spec:shell#REQ-021
  Scenario: Top row and sync mark: Sync failure
    Given a sync failed
    When the top row renders
    Then the sync mark says "Sync failed"
    And the card shows the failure and its retry action

  @spec:shell#REQ-021
  Scenario: Top row and sync mark: Health and runs
    Given two runs are active and one health check fails
    When the person opens the account menu
    Then the rail shows the count 2 on Flow
    And the Health item shows the count 1 and a failed health shape and colour

  @spec:shell#REQ-008
  Scenario: Notifications: New approval
    Given the app is in the background and approval notifications are on
    When a run needs an approval
    Then a system notification shows
    And the notification centre lists the event once

  @spec:shell#REQ-008
  Scenario: Notifications: Checks of my pull request fail
    Given pull request check notifications are on
    And a pull request that I opened has a new head commit
    When its checks fail and the next sync tick reads them
    Then a system notification shows
    And the notification centre lists the event once, and it opens the pull request

  @spec:shell#REQ-008
  Scenario: Notifications: A source is turned off
    Given run ended notifications are off in Settings / Me
    When a run ends
    Then no system notification shows
    And the notification centre lists nothing for that run

  @spec:shell#REQ-009
  Scenario: Role home: Junior sidebar
    Given the migration of `team-rights` REQ-015 gave a former junior the role `developer` with `-code.merge`
    When the app opens
    Then the main area shows Flow
    And the sidebar still lists the six places and Setup

  @spec:shell#REQ-009
  Scenario: Role home: Viewer sidebar
    Given the person has the role `viewer` with no level `none`
    When the app opens
    Then the main area shows Today
    And the sidebar still lists the six places and Setup

  @spec:shell#REQ-010
  Scenario: Settings / Me: Setting applies everywhere
    Given two projects are known
    When the person chooses the dark theme in Settings / Me
    Then both projects show the dark theme

  @spec:shell#REQ-011
  Scenario: Language: Switch to French
    Given the language is English
    When the person chooses French
    Then the sidebar, the palette and the menus show French

  @spec:shell#REQ-012
  Scenario: Native menu: Menu runs an action
    Given a project is open
    When the person chooses sync in the native menu
    Then the app runs the same sync as the card of the sync mark

  @spec:shell#REQ-013
  Scenario: Context menus: Keyboard context menu
    Given a row has focus
    When the person presses the context-menu key
    Then the menu opens with the actions of that entity
    And Escape closes it and returns focus to the row

  @spec:shell#REQ-013
  Scenario: Context menus: Open in the editor
    Given an entity has a file path and the machine has a code editor
    When the person picks Open in the editor in its menu
    Then the file opens in that editor

  @spec:shell#REQ-014
  Scenario: Update check: New version found
    Given a newer version exists
    When the app starts
    Then the notification centre lists the update once

  @spec:shell#REQ-014
  Scenario: Update check: Release address
    Given the person set a release address in Settings / Me
    When the app checks for a new version
    Then it reads that address, and the default is the latest release of the Shipyard repository

  @spec:shell#REQ-014
  Scenario: Update check: After an update
    Given the app starts on a newer version than the last run
    When the app opens
    Then it shows the changelog sections of the new versions once

  @spec:shell#REQ-015
  Scenario: Reopen last view: Restart
    Given project A was last on Code / Pull requests
    When the person restarts and opens project A
    Then the main area shows Code / Pull requests

  @spec:shell#REQ-015
  Scenario: Reopen last view: Missing view
    Given the stored view no longer exists
    When the person opens the project
    Then the main area shows the role home

  @spec:shell#REQ-016
  Scenario: No tour, no hidden tab: First run
    Given the app starts for the first time
    When the first screen renders
    Then it shows the first-run view of `add-projects`
    And it shows no tour or help text

  @spec:shell#REQ-016
  Scenario: No tour, no hidden tab: Terminal opens as a drawer
    Given Code / Terminal is not a tab
    When the person runs Open Code / Terminal from the palette
    Then the terminal drawer opens

  @spec:shell#REQ-017
  Scenario: Shell accessibility: Keyboard navigation
    Given the app is open
    When the person uses the place shortcuts and Tab
    Then focus reaches the rail, the top row, the main area and the inspector
    And each focused item shows a focus ring

  @spec:shell#REQ-008
  Scenario: Menu bar panel
    Given the menu bar item is on
    When the person clicks the icon
    Then a small panel shows the spend, the active runs, the Needs you items and the agents switch
    And a project switch in the panel moves the main window to that project
    And Escape closes the panel

  @spec:shell#REQ-005
  Scenario: Command palette: Open the terminal
    Given the Ask bar has the focus
    When the person types "Terminal" and presses Enter
    Then the terminal drawer opens

  @spec:shell#REQ-018
  Scenario: Account menu: Open the account menu
    Given a project is open
    When the person activates the account row at the foot of the rail
    Then the menu shows the theme, the language, the manual, the keyboard shortcuts, What's new, Replay the tour and Check for updates
    And the menu shows the version of the app and the Health item

  @spec:shell#REQ-018
  Scenario: Account menu: Change the theme
    Given the account menu is open
    When the person selects Dark in the theme row
    Then the interface shows in the Dark theme

  @spec:shell#REQ-019
  Scenario: Pages without the shell: First run
    Given the app starts for the first time
    When the first screen renders
    Then the page shows no rail and no top row

  @spec:shell#REQ-019
  Scenario: Pages without the shell: Close project
    Given the person has opened a project before
    When the person closes the project
    Then the card "No project is open" shows and the first run does not

  @spec:shell#REQ-019
  Scenario: Pages without the shell: No project is open
    Given the person closed the project
    When the page "No project is open" renders
    Then the page shows no rail and no top row
    And the page offers to make a new project, to clone a repository, to open a local folder and to open the Projects page

  @spec:shell#REQ-020
  Scenario: Moved controls: Inventory
    Given the fixed list of the controls of the top bar and of the status bar of before this change
    When the inventory test runs
    Then it finds each control by its role and its name in its new home
