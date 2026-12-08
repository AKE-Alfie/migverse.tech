# All site copy lives here. Edit, then run: python3 tools/build.py
# Every fact comes from Miguel's resume / stated facts. Items marked TODO need Miguel's input.
LINKEDIN = "https://linkedin.com/in/miguelr87"
EMAIL = "hello@migverse.tech"  # TODO: confirm this mailbox exists (or swap in the address Miguel wants public)

SITE = dict(
    title="Miguel Ramirez / Migverse",
    description="Miguel Ramirez (Miggy), IT professional in California: about 12 years in IT across service desk leadership, ITSM, identity and endpoint management. Off the clock: WoW Forever addons, AI and robots.",
    url="https://migverse.tech/",
    brand="Migverse",
    h1="IT professional in California: service desk, identity and endpoints.",
)

ALIAS = dict(
    name="Miggy",
    meta="Online since 2012",
    line="Off the clock I build AI agents and automations, wiring models into tools that get real work done.",
    # (label, href or None for copy button, icon). Add GitHub / CurseForge / Discord here when Miguel shares them (TODO).
    icons=[("LinkedIn", LINKEDIN, "linkedin"), ("Email", "mailto:" + EMAIL, "mail")],
)

PERSON = dict(
    name="Miguel Ramirez",
    meta="Open to new roles",
    line="California-based IT professional. Twelve years in IT, from the service desk queue to identity, endpoints and ITSM.",
    named=[("LinkedIn", LINKEDIN, "linkedin")],
)

NUMBERS = [("12 yrs", "In IT"), ("~300", "Devices reimaged"), ("3", "Languages")]
CAREER = [("2018", "IT Operations Analyst"), ("2021", "IT Helpdesk Engineer"), ("2024", "Level II IT Specialist")]

WORK_TITLE = "Delivered in the field"
WORK = [
    dict(id="refresh", accent="#4fb3ff", logo="img/mark-refresh.svg", name="Windows Refresh", caret=False,
         url=("Windows XP to 11", None),
         pitch=["About 300 devices, Windows XP to Windows 11.", " Solo, in about a month."],
         figures=[("devices", "~300"), ("months", "~1"), ("models", "8–10")],
         specs=[("Image", "Sysprepped Windows 11 image."),
                ("Baseline", "Security agents, Office, VPN."),
                ("Ready", "BitLocker, Autopilot, Intune."),
                ("Deploy", "MDT + ConfigMgr, part Autopilot."),
                ("Checks", "Drivers by model, then validated.")],
         links=[("Talk to me on LinkedIn", LINKEDIN, True), ("Email", "mailto:" + EMAIL, False)]),
    dict(id="mfa", accent="#f0a64a", logo="img/mark-mfa.svg", name="MFA Rollout", caret=False,
         url=("Identity and access migration", None),
         pitch=["Phased MFA at a 4,000-person financial firm.", " Security and infra aligned, on schedule."],
         figures=[("employees", "4,000"), ("pilot", "200"), ("desk contacts", "<3%")],
         specs=[("Alignment", "Security and infra agreed."),
                ("Phase one", "Privileged accounts first."),
                ("Pilot", "200 people, two app fixes."),
                ("Rollout", "Dept by dept over four weeks."),
                ("Result", "On time, under 3% desk contacts.")],
         links=[("Talk to me on LinkedIn", LINKEDIN, True), ("Email", "mailto:" + EMAIL, False)]),
]

SKILLS_TITLE = "What I bring"
QUOTE = (["“Luck is what happens when", " preparation meets opportunity.”"], "Seneca (attributed)", ["Seneca", "Attributed"])
SKILLS = [
    dict(id="support", accent="#8b7bff", name="What I support", sub="Identity, endpoints, cloud", specs=[
        ("Identity", "Entra ID, Okta, MFA, Conditional Access.", "Hands-on Microsoft Entra ID and Okta, MFA and Conditional Access, including a phased MFA rollout for a 4,000-person company."),
        ("Endpoints", "Intune, Jamf and MDM, across platforms.", "Windows and Windows Server, macOS, ChromeOS, iOS and Android, managed with Intune, Jamf and MDM, including an Android fleet on Intune."),
        ("Imaging", "MDT, ConfigMgr and Autopilot.", "Sysprepped images with a corporate baseline, MDT and ConfigMgr task sequences, driver injection by model, USB and PXE boot, and Autopilot."),
        ("M365", "Identity first, then the app.", "When Outlook disconnects and OneDrive won't sign in: connectivity and time sync, cached credentials, MFA re-auth, lockouts and Conditional Access, then app fixes."),
        ("Workspace", "SharePoint Online and Google Workspace.", "Microsoft 365, SharePoint Online, Teams and OneDrive alongside Google Workspace, supporting users on whichever suite they run."),
        ("Linux", "Five years on Linux.", "Five years of Linux next to Windows, macOS and ChromeOS support."),
        ("AI", "Claude, ChatGPT and Grok.", "Claude, ChatGPT and Grok in day-to-day work, plus paid AI training work as a micro1 AI Trainer."),
    ], links=[("Connect on LinkedIn", LINKEDIN, True), ("Email", "mailto:" + EMAIL, False)]),
    dict(id="run", accent="#c9d3e6", name="How I run it", sub="Service desk, ITSM, delivery", specs=[
        ("Desk", "Five years leading the desk.", "Five years leading an ITSM program and service desk, with the queue prioritised by business and production impact."),
        ("KPIs", "FCR, CSAT, MTTR, SLA, backlog.", "Created and managed help desk KPIs: first contact resolution, CSAT, MTTR, SLA compliance and backlog."),
        ("SLAs", "Set and enforced at 250+ people.", "Defined and enforced help desk SLAs at organizations with 250+ employees."),
        ("ITSM", "ServiceNow and Jira, through go-live.", "Led an ITSM rollout through go-live. Tickets and incidents in ServiceNow, and nine years in Jira."),
        ("Change", "Through a merger and acquisition.", "Worked through a merger and acquisition that changed help desk processes."),
        ("Field", "Healthcare IT, AV and low voltage.", "Healthcare and clinical IT, plus AV and low-voltage work on global projects, including conference room deployments."),
        ("Credentials", "CompTIA A+ and ITIL Foundation.", "CompTIA A+ and ITIL Foundation. Bachelor's, University of Buenos Aires (Sciences), 2005–2011. English, Spanish and Portuguese."),
    ], links=[("Email", "mailto:" + EMAIL, True), ("LinkedIn", LINKEDIN, False)]),
]
