# PresentationTools CueTimer

Controls CueTimer by [PresentationTools](https://presentationtools.com/): the CueTimer app on your network, or a cue list on CueTimer Cloud.

Requires Companion 5.1 or later and CueTimer 5 with the Companion API. For CueTimer 4, or an older CueTimer 5 build, use module version 2 (Companion lets you pick the module version in the connection's settings).

## Configuration

**Connect to**

- _CueTimer app on this network_: the CueTimer app on this or another computer.
  - CueTimer computer: the CueTimer computers Companion found on this network. Choose one to connect without typing its address, or "Manual" to enter Target IP and Target Port yourself.
  - Target IP (Manual): the computer running CueTimer. For local use 127.0.0.1.
  - Target Port: the LAN port CueTimer shows under Preferences / Network for display and control links (31609 by default). This is not the Companion TCP port of module version 2.
  - List: the CueTimer list this connection follows, or "Active list" to follow whichever list is active. Lists chosen before CueTimer was reachable are matched by number once it is.
- _CueTimer Cloud_: a cue list on CueTimer Cloud.
  - Cue list ID: the id in the cue list's control link (`?id=…`), the same one the CueTimer app asks for under Cloud.

**Connection name** (Cloud mode) is shown in CueTimer Cloud's dashboard for the cue list.

**Time zone** sets the zone End Time and the clock in Clock mode are shown in.

- _This Companion device_ (default): the time zone of the computer Companion runs on. Operators in different time zones each see their own local time.
- _CueTimer schedule time zone_: the zone set for the list in CueTimer (Preferences / General Settings / Schedule time zone, or the cue list's zone on CueTimer Cloud). Every operator sees the same time.

A CueTimer build from before this setting sends these times in the schedule time zone only; they are then shown in that zone whichever option is chosen.

**Finding CueTimer on the network.** CueTimer is listed under "CueTimer computer" when "Make CueTimer discoverable on the network" is on in CueTimer (Preferences / Network, on by default) and its network access is not limited to its own computer. Notes:

- Companion keeps the address and port the computer had when you chose it. If the computer gets another IP address, or CueTimer's LAN port is changed, choose it again.
- Discovery works within one local network (subnet). Across routed networks or VLANs, or where the network blocks Bonjour (mDNS), the computer is not listed: use Manual.
- CueTimer on the same computer as Companion: use Manual with 127.0.0.1 when it is not listed.

Connections created with module version 2 are converted automatically: the app mode with the same IP and list, on the LAN port.

- **Initialize and start a new EndTime timer** keeps the original button setting. It replaces the timers in the selected list with one running timer that ends at the next occurrence of the entered time (`HH:mm:ss`, or `HH:mm` without seconds) in the list’s time zone. Requires a CueTimer engine with support for this command.
- To go back to module version 2 afterwards, set Target Port to CueTimer's Companion TCP port again (31601 by default): the conversion replaced it with the LAN port.

## Devices

Monitor the cue list selected by this connection. A pinned list stays fixed when someone changes tabs in CueTimer. **Active list** follows the selected tab. Your own Companion connection is excluded. Other Companion connections and individual browser pages count separately.

**Available devices**

Each button follows a position on the selected cue list, including unregistered apps and browser pages. Connections are sorted by installation UUID or page ID. If the first of three devices leaves, the second moves to button 1, the third moves to button 2 and button 3 shows only **Index 3** in muted grey. **Unknown** means monitoring data is unavailable.

To prepare four buttons, drag the preset onto your page four times and set `device_index` under **Preset variables** to 1, 2, 3 and 4. Use **Set index** when no devices are connected.

**Registered devices**

1. Connect both iPads to the same cue list. Give them recognizable names in the CueTimer app's Settings.
2. Open **Registered Devices** in desktop **Preferences → Network** or in the CueTimer Cloud account dashboard. Select a connected app and register it in the desired slot.
3. In **Presets → Devices**, drag the buttons from **Registered devices** onto your page. Buttons show the device name, current view or condition, and charge when available. AC means external power.

**Set up monitoring before a device connects**

Choose **Add Device → Virtual device** in CueTimer and enter a unique name, eight-character code or full Device ID. The first unique match takes that number permanently. For multiple matches, choose **Edit** to assign an app. **Presets → Devices → Registered devices** includes offline and virtual slots. Virtual buttons show the reserved number and, on desktop, the pending name when available.

To prepare a button without reserving a number, drag **Set device ID** onto your page. Under **Preset variables**, set `device_id` to the Companion number (1–99), not the app’s installation UUID. This works offline and does not register or renumber a device. The button follows that number when a device connects or is replaced. To change the number on an unlinked button, edit **Local Variables**.

Slots 1–99 belong to the desktop installation or Cloud account. Slot 3 stays slot 3 even when 1 and 2 are empty. Change the name in the app’s Settings. Remove or replace equipment in Registered Devices. Existing numbered buttons follow the slot. Earlier experimental connection assignments are ignored. Register devices once in CueTimer to use these buttons. Direct UUID feedbacks still follow that UUID.

Empty slots and devices offline or on another list all show **Offline**, without identity or readings. A slot needs a fresh, unique match. Resolve duplicate IDs in the app's **Settings → Device ID**. A copied ID cannot distinguish two installations used at different times.

For one button without a slot, add **Device monitor button** as a feedback and pick a device. **By type, view and number** filters the live connections, sorts by Device ID (row ID for pages without one), then selects the requested position starting at 1. For example, select **Tablet or phone**, any view and position 1 to follow the first mobile device. These selections can move to another device. Browser pages and older apps without installation IDs support only automatic selection.

**Readings and warnings**

- A connected device can still be covered, inactive or waiting for data. A render warning indicates a reported stall. Software cannot confirm what an audience can see.
- Device buttons show a device icon beside the current view. A globe indicates a web browser. Only buttons following a fixed **Registered devices** show its number, such as **#3**. **None** means the display is inactive. A dash appears when there is no number or power reading to show. **AC** indicates external power. Names wrap to two lines before being abbreviated.
- The mobile app reports charge and power in Display mode, including Schedule. Control leaves them blank. The presets show amber at 10–20% on battery and red below 10%. External power and unavailable readings suppress low-battery warnings. Use **Device battery level** for a different threshold.
- For automatic selections, **Unconfirmed** means five seconds without a fresh reading. A button that follows a Device ID shows **Offline** at that point. **Offline** means the device is absent from this list after the engine's reconnect grace period. A closed socket gets five seconds from last contact, a silent device ten. **Any unexpected disconnection** ignores intentional exits and background losses. Dismiss disconnected rows in CueTimer Control.
- **Unknown** means the monitoring feed is unavailable or the engine has no monitoring support. Numbered buttons also show **Unknown** while CueTimer cannot supply its registered numbers. Engines without registration data can still populate automatic selections if they send monitoring snapshots. Older engines continue to support the timer controls. Monitoring requires a supporting engine and updated CueTimer pages. Persistent selection also requires a supporting mobile app.

**Variables**

Use `$(cuetimer:device_1_name)`, `$(cuetimer:device_1_battery)` or `$(cuetimer:device_1_view)` with your connection label. Variables for slots 1–16 are always defined. For 17–99, only registered numbers get variables, even if the device is offline or on another list. They appear when CueTimer sends the registry and disappear when the registration is removed. Each slot also exposes `id`, `type`, `status`, `connected`, `power` and `render_status`. Battery is a numeric percentage. Missing readings are blank. Connected is 1 for confirmed, 0 for offline or virtual and blank otherwise.

`connected_devices`, `connected_displays`, `connected_tablets` and `connected_phones` count live connections. Displays include Schedule and other display conditions. `disconnected_devices` counts retained disconnected rows, including intentional exits. `low_battery_devices`, `lowest_battery` and `lowest_battery_device` use known readings on battery. `device_render_errors` counts stalls. Check `device_monitoring_available` for 1 before treating a count as current.

## Available actions

- Start (fire the next timer)
- Stop (cue next)
- Stop and go back
- Pause
- Restart
- Undo
- Blackout
- Add 1 minute / Subtract 1 minute
- Add X minutes / Subtract X minutes
- Increase speed by 5% / Decrease speed by 5%
- Message
- Single Timer Mode
- Clock
- Move next up / Move next down
- Start timer with ID / Cue timer with ID
- Set duration
- Initialize list
- Initialize and start a new EndTime timer (end time as `HH:mm:ss` or `HH:mm`)

Only with the CueTimer app (not on CueTimer Cloud):

- Fullscreen, Preview, Presenter (on / off / toggle)
- NDI
- Multitimer Preview, Multitimer Fullscreen (on / off / toggle), Multitimer NDI
- Activate next list / Activate previous list / Activate this list / Activate list by number

Text options (ID, duration, minutes, end time) accept Companion variables such as `$(custom:duration)`, and can be switched to expression mode.

Newly added **Start timer with ID** / **Cue Timer with ID** actions and all **ID timer** feedbacks start with an empty ID. Enter the timer ID yourself, or use a shared local variable in expression mode. Existing buttons retain their saved IDs. An action with an empty ID sends no timer command.

Pause, Blackout, Message, Clock and Single Timer Mode toggle from the state last received from CueTimer. Two presses within the same tenth of a second, or a change made by another operator at the same moment, count as one toggle; the button then shows the real state and the next press works as expected.

## Variables

Variables are used as `$(instancename:variablename)`, e.g. `$(cuetimer:hours)`. The values are computed by CueTimer; the module does no counting.

##### Main counter

- hours, minutes, seconds: the counter as shown on the outputs, split into its parts (overtime shows a `+`). In Clock mode, or for a Clock-type timer, they are the clock in the time zone chosen under **Time zone**, with CueTimer's clock settings; with seconds hidden, `seconds` is empty.
- name
- speed
- state: the timer state as shown on CueTimer's outputs: `idle` (no timer active), `normal`, `alert1`, `alert2`, `overtime` or `paused`. See "Timer state" below.
- endTime: end of the running timer as `HH:mm:ss`, in the time zone chosen under **Time zone**
- nextTimerName, nextTimerDuration
- scheduleOffset, scheduleOffsetStatus (auto-schedule)

##### Timer state

`state` follows the look of CueTimer's outputs (Colors & Animations):

- `paused` means the active timer is paused, whatever state it was in. When it is resumed, the state is worked out again: the one from before the pause, unless the timer was edited while paused.
- `overtime` means the timer stays at or below zero: end action Overtime, or Hold at 00:00.
- A timer that hands over to the next one, repeats or stops at its end does not read `overtime` when that happens on time. It does when there is no next timer to start, or when the hand-over is more than 2 seconds late.
- Stopwatch, Clock and Text timers, and timers without a duration, are `normal` while they run.

To run actions when a timer goes into overtime, add a trigger in Companion's **Triggers** tab with the event **On variable change** for `$(cuetimer:state)` and the condition `$(cuetimer:state) == 'overtime'` (replace `cuetimer` with your connection label). The **Timer state** feedback can be used as the condition instead, and colours a button while the timer is in the chosen state. A timer that is paused in overtime and resumed reads `overtime` again, so the trigger then runs a second time.

The state needs a CueTimer version that sends it. With an older one the variable is empty and the feedback stays off. A CueTimer version from before `paused` keeps the state the timer was paused in; use the Pause status feedback there.

##### Timers with an ID

The **ID** field in CueTimer is optional and can usually be left empty. Assign an ID when you want to address a particular timer from Companion. An ID can be a number or text, such as `1`, `Opening` or `Speaker A`, and is independent of the timer's position in the list. IDs can appear in any order; moving a timer does not change which timer its ID identifies.

These variables are available only for timers with an assigned ID:

- timer_X_name
- timer_X_duration

To show the name of timer ID `1`, enter `$(cuetimer:timer_1_name)` in the button's **Style > Text** field (replace `cuetimer` with your connection label). You can add your own text around the variable, or replace it with a custom label. The Start timer with ID and Cue timer with ID sections provide presets with the matching name variable, action and background feedback already configured for each assigned ID.

To show the duration of timer ID `1`, use `$(cuetimer:timer_1_duration)` in **Style > Text**. You can combine it with the name variable and your own text, or replace it with a custom label.

The original `timer_X_name` / `timer_X_duration` variable names and **ID timer Name** / **ID timer Duration** feedbacks are retained for existing buttons. New presets use variables in **Style > Text** so you can edit the text freely.

`X` is the timer ID as shown in CueTimer. IDs made only of letters, digits, `-`, `_`, `.` and `!` are used as they are. Any other ID has those characters removed (a space becomes `_`) and gets an 8-character suffix derived from the full ID, for example `timer_A_B_546d26b2_name` for the ID `A B`. If two timers still end up with the same variable id, neither is published and the connection log names the IDs to rename.

##### Lists

- listName: the name of the list this connection follows
- listNumber: its number (0 on CueTimer Cloud)
- listGUID: its id
- listDisplayLink / listControlLink: display and control links of that list (app only)
- list_X_name: number-prefixed name of each list (e.g. `list_1_name` = `1 - ABC`) (app only)
- list_X_display_link / list_X_control_link: links of each list (app only)

## Feedbacks

##### Main counter colors from timer

- Foreground and background colors of the running timer

##### Main counter background color (status)

- Orange / black for on / off of: Fullscreen, Preview, Presenter, NDI, Message, Single Timer Mode, Clock, Pause, Blackout, Multitimer Preview, Multitimer Fullscreen, Multitimer NDI

Message feedback shows whether Message is enabled, including while the timer is idle.

##### Timer state

- Changes the style (white on red by default) while the timer is in the chosen state: Idle, Normal, Alert 1, Alert 2, Overtime or Paused. See "Timer state" under Variables.

##### Timer with ID

- ID timer name
- ID timer duration
- ID timer background

The original name and duration feedbacks replace the button text. **ID timer Name value** and **ID timer Duration value** instead supply a local variable, so the new presets keep their text editable. You can also use the `timer_X_name` and `timer_X_duration` variables in **Style > Text**.

##### Lists

- Active list: changes the style when the chosen list number is the active one (app only)

## Presets

Nearly all actions, variables and feedbacks are available from the Presets tab, in the sections Commands, List control and Feedbacks. **Initialize and start a new EndTime timer** and **Activate this list** have no preset: add them to a button as actions. On CueTimer Cloud the output and list presets are not shown.

**Start timer with ID** and **Cue timer with ID** are always available, with both the CueTimer app and Cloud. Each section starts with a clearly marked generic preset: **Start with ID — enter ID manually** or **Cue with ID — enter ID manually**. These work as templates even while offline or before IDs have been assigned. They start with an empty ID and show **Set timer ID** until you enter one. Pressing them before entering an ID sends no timer command. Once configured, they show only the matching timer’s name, just like the list-generated Start/Cue buttons; the generic label stays in the preset browser.

When a list is connected, each section also has a pair of presets for every eligible timer, in cue-list order:

- **Name / Start** shows only the timer name, and starts that ID when pressed.
- **Name / Cue**, in the Cue section, shows only the timer name, and cues that ID as the next timer when pressed.
- **Duration** shows the timer duration. Press it in the **Start** section to start that timer, or in the **Cue** section to set that timer as next.

**Change the ID in one place:** choose **When placed → Linked** in the Presets tab, then drag any ID preset onto your page. Select the button and change **timer_id** under **Preset variables**, directly below Connection. There is no need to click **Edit** or open Local Variables. The button stays linked and can receive preset updates. The action, displayed name or duration, and background all follow that value. Each button has its own Timer ID; if you use a name/action button and a separate duration button, set the ID on each button. Numeric and text IDs (such as `A` or `Speaker A`) are supported.

When the selected ID has no matching timer, both name/action and duration buttons show **ID: <value>** and **Not found**. While disconnected or waiting for the first list snapshot, they show **ID: <value>** and **Offline**. An empty ID shows **Set timer ID**. A matching timer with no name shows **Unnamed timer** on its name/action button. The normal name or duration returns automatically when the matching timer becomes available. Pressing a button with no matching timer does not send a timer command.

The name and duration are supplied by feedback-driven local variables, `$(local:timer_name)` and `$(local:timer_duration)`. You can combine these with your own text in **Style > Text**. Leave their ID references pointing to `$(local:timer_id)` so that only Timer ID needs editing.

The list-generated presets update when timers are added, removed, renamed, reordered, or assigned different IDs, and when the connection follows a different list. Timers without an ID are omitted, as are IDs whose variables cannot be published because of a collision. These list entries disappear on disconnect, but the generic presets remain available. Buttons already placed on a page continue to target their assigned ID in the list this connection follows; changing an ID in CueTimer requires changing Timer ID on those buttons.

If you place a preset as a **Copy**, or click **Edit** to unlink it for full customization, change **Timer ID** (`timer_id`) in **Local Variables** instead.

Previously placed buttons do not gain the new preset parameter automatically. Replace an older button with a freshly dragged **Linked** preset to get the direct **timer_id** field.

## Connection status

- _Selected list not found, active list will be used_: the configured list no longer exists in CueTimer; the connection follows the active list until you pick another one.
- _Cloud sync needs attention in the CueTimer control page_: CueTimer Cloud is holding a change it could not save. Commands are refused until the cue list is reloaded in the control page.
- _Fix the cue list in CueTimer Cloud, then save or re-enable this connection_: the cue list is missing, deleted or its trial has expired. After fixing it on CueTimer Cloud, save the connection settings or disable and re-enable the connection.
- _CueTimer does not support the Companion API_: the CueTimer at this address is too old for module version 3. Update CueTimer, or use module version 2.
- _This is CueTimer's port for Companion module version 2_: Target Port is CueTimer's Companion port (31601 by default), which only module version 2 can use. Set Target Port to the LAN port CueTimer shows under Preferences / Network (31609 by default). CueTimer shows a warning for this too.
- _This port speaks the protocol of Companion module version 2_: the same mistake, with a CueTimer that did not say which version it is. With CueTimer 5, set Target Port to the LAN port as above. CueTimer 4 and older cannot be used with module version 3; use module version 2.
