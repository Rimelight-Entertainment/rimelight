/**
 * The tools that Space and Rimelight Companion offer to AI agents, as data. Each one is a route of the apps' own API, so an
 * agent can do what the person can, with the same rights, checks and audit log. mcp.ts runs them. Nothing here needs the
 * database or the Workers runtime, so the tests can read it.
 *
 * A route that has no tool is in LEFT_OUT with the reason: a test compares both with every route there is.
 */
import { type McpToolMeta } from "./content/content-mcp-logic.ts";

/** How a route takes what isn't in its path: `query` (GET and DELETE), `json`, or the bytes of a file. */
type Sends = "query" | "json" | "file" | "form";

export type RouteTool = {
  name: string;
  method: string;
  /** The route, with the tool's own names for its parameters. */
  path: string;
  description: string;
  /**
   * What it takes besides the path: `name` or `name!` when it is required, and "kind: what it is". Kinds are text, int, number,
   * bool, texts, ints, object, objects, a choice such as `Task|Bug`, and any of them with `~` when null empties it.
   */
  args: Record<string, string>;
  sends: Sends;
  /** Arguments that go in the query although the rest is in the body. */
  query: string[];
  /** Needs the player's account. Only the companion has tools without one. */
  account: boolean;
};

type Options = Partial<Pick<RouteTool, "sends" | "query" | "account">>;

const tool = (
  name: string,
  route: string,
  description: string,
  args: Record<string, string> = {},
  options: Options = {},
): RouteTool => {
  const [method = "", path = ""] = route.split(" ");
  const sends = method === "GET" || method === "DELETE" ? "query" : "json";
  return { name, method, path, description, args, sends, query: [], account: true, ...options };
};

/** The parameters of a path, in words. */
const PARTS: Record<string, string> = {
  project: "Project key, such as EMB",
  issue: "Issue key, such as EMB-12",
  person: "The person's id",
  inbox: "The inbox's id, from list_inboxes",
  drive: "The drive's id, from list_drives: user:<id>, project:<id> or org:org",
  canvas: "The canvas's id",
  page: "The page's id",
  game: "The game. grand-tale when left out",
  language: "en, pt-BR or es",
};
const FILE = {
  "file_base64!": "text: The file's bytes in base64",
  "content_type!": "text: Its media type, such as image/png",
};
const NAMED_FILE = { ...FILE, "file_name!": "text: Its name, with the extension" };
const PAGED = {
  limit: "int: How many, 1 to 100",
  cursor: "text: next_cursor of the answer before",
};

const ISSUE = {
  description: "text: Markdown",
  type: "Task|Bug|Feature|Epic",
  priority: "Critical|High|Normal|Low",
  state_id: "text: A state of the project's workflow",
  assignee_id: "text: The person's id. Empty for nobody",
  parent_id: "text: The parent issue's key. Empty for none",
  sprint_id: "text: Empty for the backlog",
  estimate_points: "int~: Points",
  due_date: "text: YYYY-MM-DD. Empty for none",
  tags: "texts: Names of areas, from list_areas",
};
const PERSON = {
  title: "text: Job title",
  position_id: "text",
  department_id: "text",
  team_id: "text",
  manager_id: "text: The manager's person id",
  start_date: "text: YYYY-MM-DD",
};
const POSITION = {
  level: "text",
  description: "text",
  salary_min: "text: A whole amount",
  salary_max: "text: A whole amount",
  currency: "text: Three letters, such as EUR",
};
const SEAT = {
  team_id: "text",
  job_profile_id: "text: The position's id",
  state: "planned|open|filled|closed",
  person_id: "text: Who holds it. Empty for nobody",
  reports_to_seat_id: "text",
};
const LOCATION = {
  address: "text",
  city: "text",
  country: "text",
  timezone: "text: Such as Europe/Madrid",
  note: "text",
};
const MAIL = {
  "from!": "object: { address, name? }, an address the inbox may send as",
  "to!": "objects: [{ address, name? }]",
  cc: "objects: [{ address, name? }]",
  bcc: "objects: [{ address, name? }]",
  subject: "text",
  htmlBody: "text: The message as HTML",
  textBody: "text: The same as plain text",
  inReplyTo: "text: The message it answers",
  references: "texts: The messages of its thread",
  attachments: "objects: What upload_mail_attachment answered, or those of a stored message",
};
const TARGETS = { files: "texts: File ids", folders: "texts: Folder ids" };
const AUDIT = {
  area: "text: Such as projects, org, drive or game-content",
  action: "text",
  actor: "text: The person's id",
  scope: "text",
  targetKind: "text",
  targetId: "text",
  q: "text: Words to find",
  after: "text: From this ISO 8601 time",
  before: "text: Until this ISO 8601 time",
};
const PAGE_TYPE = {
  label: "text: Its name",
  labelPlural: "text",
  icon: "text: Such as i-lucide-box",
  color: "text: #rrggbb",
  features: "object: { routable, taxonomies, … }",
  fields: "object: { groups, fields }",
};
const TEMPLATE = {
  description: "text~",
  initialBlocks: "objects: The blocks a new page starts with",
  allowedRoles: "texts: Roles that may use it",
  requiredPermission: "text~",
  defaultProperties: "object",
};
const SWITCHES = { isPinned: "bool", isArchived: "bool", isTrashed: "bool" };
const TODO = {
  category: "text",
  priority: "low|medium|high|urgent",
  isRecurring: "bool",
  recurringInterval: "daily|weekly|monthly",
};
const BY_ID = { "id!": "text" };

const PROJECTS = [
  tool("list_projects", "GET /projects", "The projects you can see."),
  tool("get_project", "GET /projects/:project", "One project."),
  tool("create_project", "POST /projects", "Create a project. You become its admin.", {
    "key!": "text: 2 to 10 letters or digits, starting with a letter",
    "name!": "text",
    description: "text",
    lead_id: "text: The lead's person id",
  }),
  tool("update_project", "PATCH /projects/:project", "Change a project.", {
    name: "text",
    description: "text",
    lead_id: "text: Empty for nobody",
    key: "text: A new key, which renames its issues",
  }),
  tool("get_project_picture", "GET /projects/:project/image", "The project's picture."),
  tool("set_project_picture", "POST /projects/:project/image", "Set the project's picture.", FILE, {
    sends: "file",
  }),
  tool("list_project_members", "GET /projects/:project/members", "Who is in a project."),
  tool(
    "set_project_member",
    "PUT /projects/:project/members/:person",
    "Add someone, or change their role.",
    {
      "role!": "admin|member|viewer",
    },
  ),
  tool(
    "remove_project_member",
    "DELETE /projects/:project/members/:person",
    "Take someone out of a project.",
  ),
  tool("get_workflow", "GET /projects/:project/workflow", "The states an issue goes through."),
  tool("create_workflow_state", "POST /projects/:project/workflow", "Add a state.", {
    "name!": "text",
    "category!": "Unstarted|Started|Done|Cancelled",
    position: "int: From 1",
  }),
  tool("update_workflow_state", "PATCH /projects/:project/workflow/:state", "Change a state.", {
    name: "text",
    category: "Unstarted|Started|Done|Cancelled",
    position: "int: From 1",
  }),
  tool("delete_workflow_state", "DELETE /projects/:project/workflow/:state", "Delete a state."),
  tool(
    "list_issues",
    "GET /projects/:project/issues",
    "Issues of a project: by filters, or by q on its own.",
    {
      q: "text: The search language of the app, such as `assignee: me state: Open`",
      state: "text: State id",
      assignee: "text: Person id",
      type: "Task|Bug|Feature|Epic",
      priority: "Critical|High|Normal|Low",
      sprint: "text: Sprint id, or none",
      parent: "text: Issue key",
      sort: "number|-number|rank|priority|updated",
      ...PAGED,
    },
  ),
  tool("search_issues", "GET /issues/search", "Search the issues of every project you are in.", {
    "q!": "text: Words, or the search language of the app",
    ...PAGED,
  }),
  tool(
    "find_similar_issues",
    "GET /projects/:project/issues/similar",
    "Issues like the one you are about to create.",
    { "summary!": "text" },
  ),
  tool("get_issue", "GET /issues/:issue", "One issue with its links, subtasks and files."),
  tool("create_issue", "POST /projects/:project/issues", "Create an issue.", {
    "summary!": "text: One line",
    ...ISSUE,
  }),
  tool("update_issue", "PATCH /issues/:issue", "Change fields of an issue. The others stay.", {
    summary: "text: One line",
    ...ISSUE,
  }),
  tool("delete_issue", "DELETE /issues/:issue", "Delete an issue."),
  tool("list_issue_comments", "GET /issues/:issue/comments", "The comments of an issue."),
  tool("add_issue_comment", "POST /issues/:issue/comments", "Comment on an issue.", {
    "body!": "text: Markdown",
  }),
  tool("update_issue_comment", "PATCH /issues/:issue/comments/:comment", "Change a comment.", {
    "body!": "text: Markdown",
  }),
  tool("delete_issue_comment", "DELETE /issues/:issue/comments/:comment", "Delete a comment."),
  tool(
    "get_issue_activity",
    "GET /issues/:issue/activity",
    "What changed in an issue, and who did it.",
  ),
  tool("link_issues", "POST /issues/:issue/links", "Link an issue to another.", {
    "target!": "text: The other issue's key",
    "kind!": "relates|blocks|duplicates",
  }),
  tool("unlink_issues", "DELETE /issues/:issue/links/:link", "Remove a link."),
  tool("vote_issue", "PUT /issues/:issue/vote", "Vote for an issue."),
  tool("unvote_issue", "DELETE /issues/:issue/vote", "Take your vote back."),
  tool("star_issue", "PUT /issues/:issue/star", "Star an issue."),
  tool("unstar_issue", "DELETE /issues/:issue/star", "Remove your star."),
  tool("list_work", "GET /issues/:issue/work-items", "The time logged on an issue."),
  tool("log_work", "POST /issues/:issue/work-items", "Log time on an issue.", {
    "minutes!": "int",
    spent_on: "text: YYYY-MM-DD. Today when left out",
    note: "text",
  }),
  tool("delete_work", "DELETE /issues/:issue/work-items/:work", "Delete logged time."),
  tool("list_issue_files", "GET /issues/:issue/attachments", "The files of an issue."),
  tool(
    "add_issue_file",
    "POST /issues/:issue/attachments",
    "Attach a file, at most 10 MB.",
    NAMED_FILE,
    {
      sends: "file",
    },
  ),
  tool("get_issue_file", "GET /issues/:issue/attachments/:attachment", "Read a file of an issue."),
  tool(
    "delete_issue_file",
    "DELETE /issues/:issue/attachments/:attachment",
    "Delete a file of an issue.",
  ),
  tool(
    "get_backlog",
    "GET /projects/:project/backlog",
    "Issues without a sprint, in order.",
    PAGED,
  ),
  tool("rank_issue", "POST /projects/:project/backlog/rank", "Move an issue in the backlog.", {
    "issue!": "text: Its key",
    after: "text: The key it goes after",
    before: "text: The key it goes before",
  }),
  tool("list_sprints", "GET /projects/:project/sprints", "The sprints of a project."),
  tool("create_sprint", "POST /projects/:project/sprints", "Create a sprint.", {
    "name!": "text",
    "start_date!": "text: YYYY-MM-DD",
    "end_date!": "text: YYYY-MM-DD",
    goal: "text",
    state: "Planned|Active|Closed",
  }),
  tool(
    "update_sprint",
    "PATCH /projects/:project/sprints/:sprint",
    "Change, start or close a sprint.",
    {
      name: "text",
      start_date: "text: YYYY-MM-DD",
      end_date: "text: YYYY-MM-DD",
      goal: "text",
      state: "Planned|Active|Closed",
      move_unfinished_to: "text: When closing it, the sprint its open issues go to",
    },
  ),
  tool("list_areas", "GET /areas", "The areas an issue can be tagged with."),
  tool("create_area", "POST /admin/areas", "Create an area. Admins only.", {
    "name!": "text",
    color: "text: #rrggbb",
  }),
  tool("update_area", "PATCH /admin/areas/:area", "Change an area's colour. Admins only.", {
    "color!": "text: #rrggbb",
  }),
  tool("delete_area", "DELETE /admin/areas/:area", "Delete an area. Admins only."),
  tool("list_issue_types", "GET /issue-types", "The types of issues and their colours."),
  tool(
    "update_issue_type",
    "PATCH /admin/issue-types/:name",
    "Change a type's colour. Admins only.",
    {
      "color!": "text: #rrggbb",
    },
  ),
];

const COMPANY = [
  tool("who_am_i", "GET /me", "Whose account this is."),
  tool("get_my_profile", "GET /me/profile", "Your own profile."),
  tool("get_avatar", "GET /avatars/:key", "A person's photo, by the last part of avatar_url."),
  tool(
    "set_my_avatar",
    "PUT /me/avatar",
    "Set your photo: PNG, JPEG or WebP, at most 5 MB.",
    FILE,
    {
      sends: "file",
    },
  ),
  tool("list_people", "GET /people", "The directory.", {
    q: "text: Name or email",
    team: "text: Team id",
    department: "text: Department id",
    ...PAGED,
  }),
  tool("get_person", "GET /people/:person", "One person."),
  tool(
    "get_person_org",
    "GET /people/:person/org",
    "Who a person reports to, and who reports to them.",
  ),
  tool("get_org_tree", "GET /org/tree", "Who reports to whom, in the whole company."),
  tool("list_org_seats", "GET /org/seats", "The seats of the company, without money."),
  tool("list_departments", "GET /departments", "The departments."),
  tool("get_department_tree", "GET /departments/tree", "The departments as a tree."),
  tool("list_teams", "GET /teams", "The teams."),
  tool("get_team", "GET /teams/:team", "One team with its people."),
  tool("list_positions", "GET /positions", "The positions people can hold."),
  tool("list_locations", "GET /locations", "Offices, sites and remote hubs."),
  tool("create_location", "POST /admin/locations", "Create a location. Admins only.", {
    "name!": "text",
    "kind!": "office|site|remote_hub",
    ...LOCATION,
  }),
  tool("update_location", "PATCH /admin/locations/:location", "Change a location. Admins only.", {
    name: "text",
    kind: "office|site|remote_hub",
    ...LOCATION,
  }),
  tool("delete_location", "DELETE /admin/locations/:location", "Delete a location. Admins only."),
  tool("list_users", "GET /admin/users", "Everyone, inactive people too. Admins only.", {
    q: "text",
    team: "text: Team id",
    department: "text: Department id",
    ...PAGED,
  }),
  tool(
    "create_user",
    "POST /admin/users",
    "Add a person, with their sign-in and inbox. Admins only.",
    {
      "email!": "text: A company address",
      "display_name!": "text",
      ...PERSON,
    },
  ),
  tool(
    "update_user",
    "PATCH /admin/users/:person",
    "Change a person, or deactivate them. Admins only.",
    {
      ...PERSON,
      is_active: "bool",
    },
  ),
  tool(
    "delete_user",
    "DELETE /admin/users/:person",
    "Remove a person for good. Admins only.",
    {
      forward_inbox_id: "text: The inbox that gets their mail from now on",
    },
    { sends: "json" },
  ),
  tool("list_roles", "GET /admin/roles", "Who has which role. Admins only."),
  tool("grant_role", "PUT /admin/users/:person/roles/:role", "Give a person a role. Admins only."),
  tool("remove_role", "DELETE /admin/users/:person/roles/:role", "Take a role away. Admins only."),
  tool("create_department", "POST /admin/departments", "Create a department. Admins only.", {
    "name!": "text",
    parent_department_id: "text",
    head_id: "text: Person id",
  }),
  tool(
    "update_department",
    "PATCH /admin/departments/:department",
    "Change a department. Admins only.",
    {
      name: "text",
      parent_department_id: "text: Empty for none",
      head_id: "text: Empty for nobody",
    },
  ),
  tool(
    "delete_department",
    "DELETE /admin/departments/:department",
    "Delete a department. Admins only.",
  ),
  tool("create_team", "POST /admin/teams", "Create a team. Admins only.", {
    "name!": "text",
    "department_id!": "text",
    lead_id: "text: Person id",
  }),
  tool("update_team", "PATCH /admin/teams/:team", "Change a team. Admins only.", {
    name: "text",
    department_id: "text",
    lead_id: "text: Empty for nobody",
  }),
  tool("delete_team", "DELETE /admin/teams/:team", "Delete a team. Admins only."),
  tool("set_team_budget", "PUT /admin/teams/:team/budget", "Set a team's budget. Admins only.", {
    "cap!": "text: A whole amount. Empty for none",
    currency: "text: Three letters",
  }),
  tool("list_team_budgets", "GET /admin/team-budgets", "What teams may spend. Admins and HR only."),
  tool("create_position", "POST /admin/positions", "Create a position. Admins only.", {
    "title!": "text",
    ...POSITION,
  }),
  tool("update_position", "PATCH /admin/positions/:position", "Change a position. Admins only.", {
    title: "text",
    ...POSITION,
  }),
  tool("delete_position", "DELETE /admin/positions/:position", "Delete a position. Admins only."),
  tool("list_seats", "GET /admin/seats", "The seats with their pay. Admins and HR only."),
  tool("create_seat", "POST /admin/seats", "Create a seat. Admins only.", SEAT),
  tool("update_seat", "PATCH /admin/seats/:seat", "Change a seat. Admins only.", SEAT),
  tool("delete_seat", "DELETE /admin/seats/:seat", "Delete a seat. Admins only."),
  tool("list_audit_events", "GET /admin/audit", "Who did what, newest first. Admins only.", {
    ...AUDIT,
    limit: "int: 1 to 200",
    cursor: "text: next of the answer before",
  }),
  tool("get_audit_stats", "GET /admin/audit/stats", "Counts of what was done. Admins only.", AUDIT),
  tool("list_audit_alerts", "GET /admin/audit/alerts", "The alerts that went off. Admins only.", {
    limit: "int: 1 to 200",
    cursor: "text",
  }),
  tool(
    "verify_audit_log",
    "GET /admin/audit/verify",
    "Check that nobody changed the audit log. Admins only.",
  ),
  tool("export_audit_log", "GET /admin/audit/export", "The audit log as a file. Admins only.", {
    "format!": "csv|jsonl|xlsx|pdf",
    ...AUDIT,
  }),
  tool(
    "get_audit_settings",
    "GET /admin/audit/settings",
    "How long the audit log is kept, and its alerts. Admins only.",
  ),
];

const TASKS = [
  tool("list_todos", "GET /todos", "Your todos."),
  tool("create_todo", "POST /todos", "Create a todo.", {
    "title!": "text",
    dueDate: "text: ISO 8601",
    ...TODO,
  }),
  tool("finish_or_delete_todos", "POST /todos", "Complete or delete several todos at once.", {
    "action!": "batchComplete|batchDelete",
    "ids!": "texts",
  }),
  tool("update_todo", "PATCH /todos", "Change a todo, or complete it.", {
    ...BY_ID,
    title: "text",
    isCompleted: "bool",
    ...TODO,
  }),
  tool("delete_todo", "DELETE /todos", "Delete a todo.", BY_ID),
  tool("list_notes", "GET /notes", "Your notes."),
  tool("create_note", "POST /notes", "Create a note.", {
    title: "text",
    content: "text: Markdown",
    tags: "texts",
    color: "text",
    isPinned: "bool",
  }),
  tool("update_note", "PATCH /notes", "Change a note, or put it in the archive or the trash.", {
    ...BY_ID,
    title: "text",
    content: "text",
    tags: "texts",
    color: "text",
    ...SWITCHES,
  }),
  tool("delete_note", "DELETE /notes", "Delete a note for good.", BY_ID),
  tool("list_notebooks", "GET /notebooks", "Your notebooks."),
  tool("create_notebook", "POST /notebooks", "Create a notebook.", {
    title: "text",
    color: "text",
    isPinned: "bool",
    content: "text: Its first entry",
  }),
  tool(
    "update_notebook",
    "PATCH /notebooks",
    "Change a notebook, or put it in the archive or the trash.",
    {
      ...BY_ID,
      title: "text",
      color: "text",
      ...SWITCHES,
    },
  ),
  tool("delete_notebook", "DELETE /notebooks", "Delete a notebook for good.", BY_ID),
  tool("list_notebook_entries", "GET /notebooks/entries", "The entries of a notebook.", {
    "id!": "text: The notebook's id",
  }),
  tool("create_notebook_entry", "POST /notebooks/entries", "Write an entry.", {
    "notebookId!": "text",
    "content!": "text",
  }),
  tool("update_notebook_entry", "PATCH /notebooks/entries", "Change an entry.", {
    ...BY_ID,
    content: "text",
  }),
  tool("delete_notebook_entry", "DELETE /notebooks/entries", "Delete an entry.", BY_ID),
];

const CANVASES = [
  tool(
    "list_canvases",
    "GET /canvases",
    "Your canvases, those shared with you, or those of a project.",
    {
      "scope!": "personal|shared|project",
      project: "text: Project key, for project",
      archived: "bool: The archived ones instead",
    },
  ),
  tool("create_canvas", "POST /canvases", "Create a canvas.", {
    "title!": "text",
    project_key: "text: Left out for a personal one",
  }),
  tool("get_canvas", "GET /canvases/:canvas", "One canvas, without what is on it."),
  tool(
    "read_canvas",
    "GET /canvases/:canvas/snapshot",
    "Everything on a canvas: its items in drawing order, and its files.",
  ),
  tool(
    "change_canvas_items",
    "POST /canvases/:canvas/items",
    "Add, change or delete items. People who have the canvas open see it at once. Every item has props x, y, w, h, and may have rot, opacity, locked, group and frame. Text: text, color, fill, size, align. Shape: shape (rect, ellipse, diamond, line, arrow), stroke, fill, sw, pts. Stroke: pts [[x, y]], color, sw. Frame: title. Image and Video: asset, name. Colours are ink, gray, red, orange, yellow, green, teal, blue, purple, pink and white.",
    {
      "changes!":
        "objects: At most 200 of { action: create, update or delete, item_id: a new UUID for create, kind: Text, Shape, Stroke, Frame, Image or Video, z: letters and digits, drawn in that order, props: a null value removes one }",
    },
  ),
  tool("rename_canvas", "PATCH /canvases/:canvas", "Rename a canvas.", { "title!": "text" }),
  tool("archive_canvas", "POST /canvases/:canvas/archive", "Archive a canvas."),
  tool("unarchive_canvas", "POST /canvases/:canvas/unarchive", "Bring a canvas back."),
  tool("delete_canvas", "DELETE /canvases/:canvas", "Delete an archived canvas for good."),
  tool("move_canvas", "POST /canvases/:canvas/move", "Move a personal canvas to a project.", {
    "project_key!": "text",
  }),
  tool("list_canvas_shares", "GET /canvases/:canvas/shares", "Whom a canvas is shared with."),
  tool("share_canvas", "PUT /canvases/:canvas/shares/:person", "Share a personal canvas.", {
    "role!": "Viewer|Editor",
  }),
  tool(
    "unshare_canvas",
    "DELETE /canvases/:canvas/shares/:person",
    "Stop sharing a canvas with someone.",
  ),
  tool("list_canvas_files", "GET /canvases/:canvas/assets", "The pictures and videos of a canvas."),
  tool(
    "add_canvas_picture",
    "POST /canvases/:canvas/assets",
    "Upload a picture. Then add an Image item with its id as asset.",
    NAMED_FILE,
    {
      sends: "file",
    },
  ),
  tool(
    "add_canvas_picture_from_url",
    "POST /canvases/:canvas/assets/from-url",
    "Import a picture from an https link.",
    {
      "url!": "text",
    },
  ),
  tool("get_canvas_file", "GET /canvases/:canvas/assets/:asset", "Look at a picture of a canvas."),
  tool(
    "delete_canvas_file",
    "DELETE /canvases/:canvas/assets/:asset",
    "Delete a picture or video of a canvas.",
  ),
  tool("get_my_canvas_quota", "GET /me/quota", "The space your canvases use."),
  tool(
    "get_project_canvas_quota",
    "GET /projects/:project/quota",
    "The space a project's canvases use.",
  ),
];

const DRIVE = [
  tool(
    "list_drives",
    "GET /drive/drives",
    "The drives you can see: yours, your projects' and the company's.",
  ),
  tool("get_drive", "GET /drive/drives/:drive", "One drive: its size, limits and what you may do."),
  tool("list_drive_folder", "GET /drive/drives/:drive/list", "What is in a folder.", {
    folder: "text: Folder id. The top when left out",
    trash: "1: The trash instead",
  }),
  tool("search_drive", "GET /drive/drives/:drive/search", "Find files and folders.", {
    q: "text",
    type: "image|video|audio|document|archive|other",
    tag: "text",
  }),
  tool("create_drive_folder", "POST /drive/drives/:drive/folders", "Create a folder.", {
    "name!": "text",
    parent: "text~: Folder id",
  }),
  tool(
    "update_drive_folder",
    "PATCH /drive/drives/:drive/folders/:folder",
    "Rename or move a folder.",
    {
      name: "text",
      parent: "text~: Folder id. Null for the top",
    },
  ),
  tool(
    "update_drive_file",
    "PATCH /drive/drives/:drive/files/:file",
    "Rename, move, tag or publish a file.",
    {
      name: "text",
      folder: "text~: Folder id. Null for the top",
      tags: "texts",
      public: "bool: Anyone with the link can read it",
    },
  ),
  tool(
    "read_drive_file",
    "GET /drive/drives/:drive/files/:file/content",
    "Read a file: text, or a picture you can look at.",
  ),
  tool(
    "get_drive_thumbnail",
    "GET /drive/drives/:drive/files/:file/thumb",
    "A small picture of a file.",
  ),
  tool(
    "list_drive_file_uses",
    "GET /drive/drives/:drive/files/:file/refs",
    "Where a file is used.",
  ),
  tool(
    "trash_drive_items",
    "POST /drive/drives/:drive/trash",
    "Put files and folders in the trash.",
    {
      ...TARGETS,
      force: "1: Also those that are used somewhere",
    },
    { query: ["force"] },
  ),
  tool(
    "restore_drive_items",
    "POST /drive/drives/:drive/restore",
    "Take files and folders out of the trash.",
    TARGETS,
  ),
  tool(
    "purge_drive_items",
    "DELETE /drive/drives/:drive/purge",
    "Delete files and folders of the trash for good.",
    {
      ...TARGETS,
      force: "1: Also those that are used somewhere",
    },
    { sends: "json", query: ["force"] },
  ),
  tool(
    "transfer_drive_items",
    "POST /drive/drives/:drive/transfer",
    "Copy or move files and folders to another drive.",
    {
      "to!": "text: The other drive's id",
      "mode!": "copy|move",
      folder: "text~: The folder there",
      ...TARGETS,
    },
  ),
  tool("get_drive_references", "GET /drive/resolve", "What drive:// links point at.", {
    "uri!": "texts: At most 100",
  }),
  tool(
    "list_drive_roles",
    "GET /admin/drive/roles",
    "The drive roles and what they allow. Admins only.",
  ),
  tool("create_drive_role", "POST /admin/drive/roles", "Create a drive role. Admins only.", {
    "name!": "text",
    "permissions!": "texts: Such as drive.view, as list_drive_roles shows",
  }),
  tool("update_drive_role", "PATCH /admin/drive/roles/:role", "Change a drive role. Admins only.", {
    name: "text",
    permissions: "texts",
  }),
  tool("delete_drive_role", "DELETE /admin/drive/roles/:role", "Delete a drive role. Admins only."),
  tool(
    "list_drive_assignments",
    "GET /admin/drive/assignments",
    "Who has which role on a drive. Admins only.",
    {
      "drive!": "text: Drive id",
    },
  ),
  tool(
    "assign_drive_role",
    "PUT /admin/drive/assignments",
    "Give a person a role on a drive. Admins only.",
    {
      "drive!": "text: Drive id",
      "employee_id!": "text: Person id",
      "role_id!": "text",
    },
    { query: ["drive"] },
  ),
  tool(
    "unassign_drive_role",
    "DELETE /admin/drive/assignments",
    "Take a person's role on a drive away. Admins only.",
    {
      "drive!": "text: Drive id",
      "employee!": "text: Person id",
    },
  ),
  tool("list_drive_tags", "GET /admin/drive/tags", "The tags a file can have. Admins only."),
  tool("create_drive_tag", "POST /admin/drive/tags", "Create a tag. Admins only.", {
    "name!": "text",
    "color!": "text: #rrggbb",
    sort: "int",
  }),
  tool("update_drive_tag", "PATCH /admin/drive/tags/:tag", "Change a tag. Admins only.", {
    name: "text",
    color: "text: #rrggbb",
    sort: "int",
  }),
  tool("delete_drive_tag", "DELETE /admin/drive/tags/:tag", "Delete a tag. Admins only."),
];

const INBOX = "/mail/inboxes/:inbox";
const MAILS = [
  tool(
    "list_inboxes",
    "GET /mail/inboxes",
    "The inboxes you can read, and the addresses each may send as.",
  ),
  tool("can_send_mail", "GET /mail/capabilities", "Whether mail can be sent now."),
  tool(
    "list_mail_threads",
    `GET ${INBOX}/threads`,
    "The threads of a folder or a label, newest first.",
    {
      folder: "inbox|sent|drafts|scheduled|archive|spam|trash",
      label: "text",
      limit: "int: 1 to 200",
      before: "number: Older than this time, in milliseconds",
    },
  ),
  tool("get_mail_thread", `GET ${INBOX}/threads/:thread`, "Every message of a thread."),
  tool("search_mail", `GET ${INBOX}/search`, "Search an inbox.", { "q!": "text" }),
  tool(
    "update_messages",
    `PATCH ${INBOX}/messages`,
    "Mark messages as read, star, move or label them.",
    {
      "ids!": "texts: Message ids",
      "patch!": "object: { read, starred, folder, addLabels, removeLabels }",
    },
  ),
  tool(
    "delete_messages",
    `DELETE ${INBOX}/messages`,
    "Delete messages for good.",
    {
      "ids!": "texts: Message ids",
    },
    { sends: "json" },
  ),
  tool("get_raw_message", `GET ${INBOX}/messages/:message/raw`, "A message exactly as it came."),
  tool(
    "get_message_calendar",
    `GET ${INBOX}/messages/:message/calendar`,
    "The calendar file of a message.",
  ),
  tool(
    "get_invitation",
    `GET ${INBOX}/messages/:message/invite`,
    "The invitation in a message, and your answer.",
  ),
  tool(
    "answer_invitation",
    `POST ${INBOX}/messages/:message/rsvp`,
    "Answer an invitation. This sends an email.",
    {
      "status!": "ACCEPTED|TENTATIVE|DECLINED",
    },
  ),
  tool(
    "send_invitation",
    `POST ${INBOX}/invites`,
    "Invite people to something. This sends an email.",
    {
      "from!": "object: { address, name? }",
      "to!": "objects: [{ address, name? }]",
      "summary!": "text: What it is",
      "start!": "text: ISO 8601",
      "end!": "text: ISO 8601",
      location: "text",
      description: "text",
    },
  ),
  tool("get_mail_attachment", `GET ${INBOX}/attachments/:attachment`, "Read a file of a message.", {
    "msg!": "text: The message's id",
  }),
  tool(
    "upload_mail_attachment",
    `POST ${INBOX}/attachments`,
    "Upload a file for a message you write.",
    NAMED_FILE,
    {
      sends: "form",
    },
  ),
  tool("list_mail_drafts", `GET ${INBOX}/drafts`, "The drafts of an inbox."),
  tool("get_mail_draft", `GET ${INBOX}/drafts/:draft`, "One draft."),
  tool(
    "save_mail_draft",
    `PUT ${INBOX}/drafts/:draft`,
    "Write a draft, in place of what it was. A new one takes a UUID you make up. With scheduledAt it is sent at that time.",
    {
      ...MAIL,
      "to!": "objects: [{ address, name? }]. May be empty",
      scheduledAt: "number: When to send it, in milliseconds",
    },
  ),
  tool("delete_mail_draft", `DELETE ${INBOX}/drafts/:draft`, "Delete a draft."),
  tool("send_mail_draft", `POST ${INBOX}/send`, "Send a draft now.", { "draftId!": "text" }),
  tool("send_mail", `POST ${INBOX}/send`, "Send an email now.", MAIL),
  tool("get_signature", `GET ${INBOX}/signature`, "The signature of an inbox."),
  tool("set_signature", `PUT ${INBOX}/signature`, "Change the signature of an inbox.", {
    "html!": "text",
    "text!": "text",
  }),
  tool("list_mail_labels", `GET ${INBOX}/labels`, "The labels of an inbox."),
  tool("save_mail_label", `PUT ${INBOX}/labels`, "Create a label or change its colour.", {
    "name!": "text",
    "color!": "text",
  }),
  tool(
    "delete_mail_label",
    `DELETE ${INBOX}/labels`,
    "Delete a label.",
    { "name!": "text" },
    { sends: "json" },
  ),
  tool("list_blocked_senders", `GET ${INBOX}/blocklist`, "The senders an inbox blocks."),
  tool("block_sender", `POST ${INBOX}/blocklist`, "Block a sender.", {
    "pattern!": "text: An address or a domain",
  }),
  tool(
    "unblock_sender",
    `DELETE ${INBOX}/blocklist`,
    "Stop blocking a sender.",
    { "pattern!": "text" },
    {
      sends: "json",
    },
  ),
  tool("list_contacts", `GET ${INBOX}/contacts`, "People to write to.", {
    q: "text",
    limit: "int: 1 to 100",
  }),
  tool("save_contact", `PUT ${INBOX}/contacts`, "Save a contact.", {
    "address!": "text",
    name: "text",
  }),
  tool(
    "delete_contact",
    `DELETE ${INBOX}/contacts`,
    "Delete a contact.",
    { "address!": "text" },
    {
      sends: "json",
    },
  ),
  tool(
    "list_shared_inboxes",
    "GET /admin/mail/inboxes",
    "Every inbox of the company. Admins only.",
  ),
  tool("create_shared_inbox", "POST /admin/mail/inboxes", "Create a shared inbox. Admins only.", {
    "address!": "text: A company address",
    "display_name!": "text",
    team_ids: "texts: The teams that read it",
  }),
  tool(
    "update_shared_inbox",
    "PATCH /admin/mail/inboxes/:inbox",
    "Change or archive a shared inbox. Admins only.",
    {
      display_name: "text",
      archived: "bool",
      team_ids: "texts",
    },
  ),
  tool(
    "list_mail_aliases",
    "GET /admin/mail/aliases",
    "Addresses that deliver to another inbox. Admins only.",
  ),
  tool("create_mail_alias", "POST /admin/mail/aliases", "Create an alias. Admins only.", {
    "address!": "text",
    "inbox_id!": "text",
  }),
  tool(
    "update_mail_alias",
    "PATCH /admin/mail/aliases/:alias",
    "Point an alias at another inbox. Admins only.",
    {
      "inbox_id!": "text",
    },
  ),
  tool("delete_mail_alias", "DELETE /admin/mail/aliases/:alias", "Delete an alias. Admins only."),
];

/** Pages: what the tools in content-mcp.ts don't do already. */
const PAGES = [
  tool(
    "update_page",
    "PATCH /content/pages/:page",
    "Change a page's address, place or visibility, or put it in the archive or the trash. Its text is changed in a draft.",
    {
      visibility: "Internal|Public",
      slug: "text",
      is_archived: "bool",
      is_trashed: "bool",
      parent_id: "text~",
      position: "int",
    },
  ),
  tool(
    "move_page",
    "PATCH /content/pages/:page/scope",
    "Move a page to another project, team or department, or to the company.",
    {
      "scopeKind!": "Project|Team|Department|Company",
      "scopeId!": "text~: Null for Company",
    },
  ),
  tool("delete_page", "DELETE /content/pages/:page", "Delete a page of the trash for good."),
  tool("find_mentions", "GET /content/mentions", "What a page can mention, by name.", {
    q: "text",
    limit: "int",
  }),
  tool(
    "list_drafts",
    "GET /content/drafts",
    "Page drafts that are yours, that you help with, or that wait for your review.",
    {
      status: "Open|InReview",
      role: "mine|member|reviewer",
    },
  ),
  tool("list_page_drafts", "GET /content/pages/:page/drafts", "The drafts of one page."),
  tool("add_draft_member", "POST /content/drafts/:draft/members", "Let someone write in a draft.", {
    "userId!": "text: Person id",
  }),
  tool(
    "remove_draft_member",
    "DELETE /content/drafts/:draft/members/:person",
    "Take someone out of a draft.",
  ),
  tool("discard_draft", "POST /content/drafts/:draft/discard", "Throw a page draft away."),
  tool(
    "list_page_comments",
    "GET /content/pages/:page/comments",
    "The comments on a page or on a draft of it.",
    {
      draftId: "text",
    },
  ),
  tool(
    "add_page_comment",
    "POST /content/pages/:page/comments",
    "Comment on a page or a draft of it.",
    {
      "body!": "text",
      draftId: "text",
      blockId: "text: The block it is about",
      parentId: "text: The comment it answers",
    },
  ),
  tool("update_page_comment", "PATCH /content/comments/:comment", "Change a comment.", {
    "body!": "text",
  }),
  tool(
    "resolve_page_comment",
    "POST /content/comments/:comment/resolve",
    "Mark a comment as settled.",
  ),
  tool(
    "reopen_page_comment",
    "POST /content/comments/:comment/reopen",
    "Open a settled comment again.",
  ),
  tool("delete_page_comment", "DELETE /content/comments/:comment", "Delete a comment."),
  tool(
    "create_page_type",
    "POST /content/page-types",
    "Create a page type. Content editors only.",
    {
      "collection!": "wiki|blog|docs|legal",
      "slug!": "text",
      ...PAGE_TYPE,
      "label!": "text: Its name",
    },
  ),
  tool(
    "update_page_type",
    "PATCH /content/page-types/:collection/:type",
    "Change a page type. Content editors only.",
    {
      slug: "text: A new address",
      ...PAGE_TYPE,
    },
  ),
  tool(
    "delete_page_type",
    "DELETE /content/page-types/:collection/:type",
    "Delete a page type without pages. Content editors only.",
  ),
  tool(
    "list_taxonomies",
    "GET /content/taxonomies",
    "The ways pages are sorted, such as categories.",
  ),
  tool("list_templates", "GET /content/templates", "The templates of pages.", {
    collection: "wiki|blog|docs|legal",
  }),
  tool("create_template", "POST /content/templates", "Create a template. Content editors only.", {
    "slug!": "text",
    "title!": "text",
    "collection!": "wiki|blog|docs|legal",
    "pageType!": "text: The page type's slug",
    ...TEMPLATE,
  }),
  tool(
    "update_template",
    "PATCH /content/templates/:template",
    "Change a template. Content editors only.",
    {
      title: "text",
      collection: "wiki|blog|docs|legal",
      pageType: "text",
      ...TEMPLATE,
    },
  ),
  tool(
    "delete_template",
    "DELETE /content/templates/:template",
    "Delete a template. Content editors only.",
  ),
];

/** Game content: what the tools in game-content-mcp.ts don't do already. */
const GAME = [
  tool(
    "discard_content_draft",
    "DELETE /game-content/:game/records/:record/draft",
    "Throw the draft of a game record away. A record that was never live goes with it.",
    {
      "revision!": "int: From get_content",
    },
  ),
  tool(
    "add_content_image",
    "PUT /game-content/:game/images/:hash",
    "Upload a picture for a game record. Then put its hash in the record's image field.",
    FILE,
    {
      sends: "file",
    },
  ),
  tool(
    "get_content_image",
    "GET /game-content/:game/images/:hash",
    "Look at a picture of a game record.",
  ),
  tool(
    "list_releases",
    "GET /game-content/:game/releases",
    "Every release and candidate, and what is live or in test.",
  ),
  tool(
    "list_release_contents",
    "GET /game-content/:game/releases/:release/contents",
    "The records of a release.",
    {
      after: "text: The last id of the answer before",
    },
  ),
  tool(
    "write_patch_notes",
    "PUT /game-content/:game/releases/:release/notes",
    "Write the introduction of a candidate's patch notes, or leave records out of them.",
    {
      "text!": "object: The text by language",
      "leave_out!": "texts: Ids of records",
    },
  ),
  tool(
    "approve_release",
    "POST /game-content/:game/releases/:release/approve",
    "Approve a candidate, by its id from list_releases. `gtc release` in the game's folder makes one from the ready drafts. Show the person what it changes and ask them first.",
  ),
  tool(
    "test_release",
    "POST /game-content/:game/releases/:release/test",
    "Put an approved candidate in a test slot, in place of what is there.",
    {
      "slot!": "hotfix|next: next when it needs a new build of the game",
    },
  ),
  tool(
    "copy_release_files",
    "POST /game-content/:game/releases/:release/files",
    "Prepare the wiki's files of a release. Repeat until left is 0, then it can go live. Only needed while the wiki is open.",
  ),
  tool(
    "release_live",
    "POST /game-content/:game/releases/:release/live",
    "Put a tested candidate live for all players. One that needs a new build goes live in maintenance, which people start. Ask the person first.",
    {
      "version!": "text: The candidate's version, as a confirmation",
    },
  ),
  tool(
    "drop_release",
    "POST /game-content/:game/releases/:release/drop",
    "Give up a candidate. Its drafts stay.",
  ),
  tool(
    "list_game_servers",
    "GET /game-content/:game/servers",
    "The running game servers, and the builds that may play.",
  ),
  tool(
    "list_game_blocks",
    "GET /game-content/:game/blocks",
    "The releases and records that are blocked.",
  ),
  tool(
    "list_build_pins",
    "GET /game-content/:game/pins",
    "The build each Git branch of the game uses.",
  ),
  tool("remove_build_pin", "DELETE /game-content/:game/pins", "Forget the build of a branch.", {
    "branch!": "text",
  }),
  tool(
    "list_suggestions",
    "GET /game-content/:game/suggestions",
    "What players say is wrong on the wiki.",
    {
      status: "new|in_review|accepted|declined|released",
      skip: "int",
    },
  ),
  tool(
    "decide_suggestion",
    "POST /game-content/:game/suggestions/:suggestion",
    "Accept or decline a player's suggestion. Make the fix in a draft before you accept it.",
    {
      "status!": "new|in_review|accepted|declined",
      reason: "text: Why it was declined. The player reads it",
      draft: "text: The key of the record with the fix",
    },
  ),
  tool(
    "list_player_posts",
    "GET /game-content/:game/builds",
    "Decks and guides of players, for moderators.",
    {
      view: "reported|everyone|featured|removed",
      q: "text: Name, author or address",
    },
  ),
  tool(
    "get_player_picture",
    "GET /game-content/:game/player-pictures/:hash",
    "Look at a picture of a player's guide, for moderators.",
  ),
  tool(
    "moderate_player_post",
    "POST /game-content/:game/builds/:address/decide",
    "Keep, remove, bring back or feature a player's deck or guide.",
    {
      "action!": "keep|remove|restore|feature|unfeature",
      reason: "text: Why it was removed. The author reads it",
      block: "bool: Also stop the author from publishing",
    },
  ),
];

export const SPACE_TOOLS: RouteTool[] = [
  ...PROJECTS,
  ...COMPANY,
  ...TASKS,
  ...CANVASES,
  ...DRIVE,
  ...MAILS,
  ...PAGES,
  ...GAME,
];

const OPEN = { account: false };
const LANGUAGE = { language: "en|pt-BR|es" };

/** The companion's plain routes. companion-mcp.ts has the tools for decks and guides. */
export const COMPANION_TOOLS: RouteTool[] = [
  tool(
    "get_game",
    "GET /game/:game",
    "The live version of the game, and the lists of its database.",
    LANGUAGE,
    OPEN,
  ),
  tool(
    "search_game",
    "GET /game/:game/search",
    "Search the database of the game.",
    { "q!": "text", ...LANGUAGE },
    OPEN,
  ),
  tool(
    "list_game_pages",
    "GET /game/:game/wiki/:list",
    "The pages of one list, such as items.",
    LANGUAGE,
    OPEN,
  ),
  tool(
    "get_game_page",
    "GET /game/:game/wiki/:list/:page",
    "Everything about one thing of the game. Its address is <list>/<page>.",
    LANGUAGE,
    OPEN,
  ),
  tool(
    "get_game_picture",
    "GET /game/:game/images/:hash",
    "Look at a picture of the game.",
    {},
    OPEN,
  ),
  tool(
    "list_patch_notes",
    "GET /game/:game/releases",
    "The versions of the game, newest first.",
    {},
    OPEN,
  ),
  tool(
    "get_patch_notes",
    "GET /game/:game/releases/:version",
    "What changed in a version.",
    {},
    OPEN,
  ),
  tool(
    "search_posts",
    "GET /game/:game/builds",
    "Find decks and guides that players share with everyone.",
    {
      kind: "deck|guide",
      tale: "text: For guides, such as grand-crusade or tale-c",
      hero: "text: For decks, the hero card's id",
      tag: "text: One of `tags` in the answer",
      q: "text",
      author: "text",
      sort: "new|votes|followers",
      skip: "int: 30 for the second page",
    },
    OPEN,
  ),
  tool(
    "get_post",
    "GET /game/:game/builds/:address",
    "One deck or guide, with the names of what is in it.",
    {
      "language!": "en|pt-BR|es",
    },
    OPEN,
  ),
  tool(
    "get_guide_picture",
    "GET /game/:game/pictures/:hash",
    "Look at a picture of a guide.",
    {},
    OPEN,
  ),
  tool("get_author", "GET /game/:game/authors/:name", "The profile of an author.", {}, OPEN),
  tool(
    "get_my_library",
    "GET /game/:game/mine",
    "The player's own decks and guides, private ones too, what they follow, and whom they follow or block.",
  ),
  tool(
    "delete_post",
    "DELETE /game/:game/builds/:address",
    "Delete the player's own deck or guide.",
  ),
  tool("vote_post", "PUT /game/:game/builds/:address/vote", "Vote for a deck or guide."),
  tool("unvote_post", "DELETE /game/:game/builds/:address/vote", "Take the vote back."),
  tool(
    "follow_post",
    "PUT /game/:game/builds/:address/follow",
    "Follow a deck or guide, to hear when it changes.",
  ),
  tool("unfollow_post", "DELETE /game/:game/builds/:address/follow", "Stop following it."),
  tool(
    "report_post",
    "POST /game/:game/builds/:address/report",
    "Report a deck or guide to the staff.",
    {
      "kind!": "offensive|spam|personal|illegal|other",
      "text!": "text: What is wrong. May be empty",
    },
  ),
  tool("follow_author", "PUT /game/:game/authors/:name/follow", "Follow an author."),
  tool("unfollow_author", "DELETE /game/:game/authors/:name/follow", "Stop following an author."),
  tool("block_author", "PUT /game/:game/authors/:name/block", "Hide everything of an author."),
  tool("unblock_author", "DELETE /game/:game/authors/:name/block", "Show an author again."),
  tool(
    "add_guide_picture",
    "PUT /game/:game/pictures/:hash",
    "Upload a picture for a guide, at most 2 MB. Use its hash in a picture block.",
    FILE,
    {
      sends: "file",
    },
  ),
  tool("get_my_profile", "GET /player/me", "The player's public name and text."),
  tool(
    "set_my_profile",
    "PUT /player/profile",
    "Set the player's public name and text. A name is needed before anything can be saved.",
    {
      "name!": "text: 3 to 24 letters and digits",
      "about!": "text: May be empty",
    },
  ),
  tool(
    "list_my_suggestions",
    "GET /game/:game/suggestions",
    "What the player suggested for the database, and what became of it.",
  ),
  tool(
    "suggest_correction",
    "POST /game/:game/suggestions",
    "Tell the staff that something in the database is wrong.",
    {
      "record!": "text: The page's id",
      "version!": "text: The version the player saw",
      "language!": "en|pt-BR|es",
      "text!": "text: What is wrong",
      part: "text: The part of the page",
      seen: "text: What it says now",
    },
  ),
];

/** The routes that content-mcp.ts, game-content-mcp.ts and companion-mcp.ts have a tool of their own for. */
export const OWN_TOOLS = [
  "GET /content/page-types",
  "GET /content/pages",
  "POST /content/pages",
  "GET /content/pages/:id",
  "POST /content/pages/:id/drafts",
  "POST /content/drafts/:id/publish",
  "GET /game-content/:title/types",
  "GET /game-content/:title/records",
  "POST /game-content/:title/records",
  "GET /game-content/:title/records/:id/history",
  "PUT /game-content/:title/records/:id/draft",
  "POST /drive/drives/:id/uploads",
  "PUT /drive/drives/:id/uploads/:fid/parts/:n",
  "POST /drive/drives/:id/uploads/:fid/complete",
  "GET /game/:title/pack",
  "POST /game/:title/builds",
  "PUT /game/:title/builds/:address",
];

const PEOPLE_DECIDE = "People decide this in Space (PROJECT.md, 6.8)";
const COMPILED = "Space or gtc compiles it and uploads the result";
const LIVE = "The live connection of an open app";
const SIGN_IN = "Signing in and out, which the agent's own app does";
const IN_PARTS = "A file too large for an agent, sent in parts by the app";
const PUBLIC_SITE = "What the website itself reads: get_page and search_pages have it";

/** Every other route, and why agents don't have it. */
export const LEFT_OUT: Record<string, string> = {
  "GET /health": "Only says that the server runs",
  "GET /auth/login": SIGN_IN,
  "GET /auth/callback": SIGN_IN,
  "POST /auth/exchange": SIGN_IN,
  "POST /auth/signout": SIGN_IN,
  "GET /player/login": SIGN_IN,
  "POST /player/exchange": SIGN_IN,
  "POST /player/signout": SIGN_IN,
  "DELETE /player/me":
    "Deletes the whole account. The player does that in the app or on the website",
  "GET /releases/:os/:name": "Downloads of the apps",
  "GET /apps/:app/releases/:os/:name": "Downloads of the apps",
  "PUT /admin/audit/settings": "An agent must not change the log of what it does",
  "POST /admin/audit/purge": "An agent must not change the log of what it does",
  "POST /content/versions/:id/approve": PEOPLE_DECIDE,
  "POST /content/versions/:id/reject": PEOPLE_DECIDE,
  "POST /game-content/:title/releases": COMPILED,
  "POST /game-content/:title/restores": COMPILED,
  "POST /game-content/:title/releases/:id/revoke": PEOPLE_DECIDE,
  "POST /game-content/:title/maintenance": PEOPLE_DECIDE,
  "POST /game-content/:title/maintenance/switch": PEOPLE_DECIDE,
  "POST /game-content/:title/maintenance/open": PEOPLE_DECIDE,
  "POST /game-content/:title/maintenance/cancel": PEOPLE_DECIDE,
  "POST /game-content/:title/blocks": PEOPLE_DECIDE,
  "POST /game-content/:title/blocks/:id/lift": PEOPLE_DECIDE,
  "POST /game-content/:title/servers/:id/finish": PEOPLE_DECIDE,
  "POST /game-content/:title/public": PEOPLE_DECIDE,
  "DELETE /game-content/:title/public": PEOPLE_DECIDE,
  "PUT /game-content/:title/types": "Types are files of the game project, sent by gtc",
  "GET /game-content/:title/contents": COMPILED,
  "PUT /game-content/:title/packs/:hash": COMPILED,
  "GET /game-content/:title/packs/:hash": COMPILED,
  "POST /game-content/:title/dev-builds": COMPILED,
  "POST /game-content/:title/builds": "gtc registers a build of the game",
  "GET /game-content/:title/backup": "gtc saves the full export to a folder",
  "GET /game-content/:title/backup/:table": "gtc saves the full export to a folder",
  "POST /game-content/:title/backups": "gtc saves the full export to a folder",
  "POST /game-content/:title/records/:id/live-ticket": LIVE,
  "POST /content/drafts/:id/live-ticket": LIVE,
  "POST /content/pages/:id/live-ticket": LIVE,
  "GET /content/live/:room": LIVE,
  "POST /canvases/:id/live-ticket": LIVE,
  "GET /canvases/:id/live": LIVE,
  "GET /mail/events": LIVE,
  "POST /mail/events/ticket": LIVE,
  "GET /canvases/:id/assets/:asset/thumbs/:px": "get_canvas_file has the whole picture",
  "PUT /canvases/:id/assets/:asset/thumbs/:px": "The app makes the small pictures",
  "PUT /drive/drives/:id/files/:fid/thumb": "The app makes the small pictures",
  "POST /canvases/:id/uploads": IN_PARTS,
  "PUT /canvases/:id/uploads/:upload/parts/:n": IN_PARTS,
  "POST /canvases/:id/uploads/:upload/complete": IN_PARTS,
  "DELETE /canvases/:id/uploads/:upload": IN_PARTS,
  "GET /drive/drives/:id/uploads/:fid": IN_PARTS,
  "DELETE /drive/drives/:id/uploads/:fid": IN_PARTS,
  "POST /drive/drives/:id/files/:fid/refs": "Pages, issues and notes record their files themselves",
  "DELETE /drive/drives/:id/files/:fid/refs":
    "Pages, issues and notes record their files themselves",
  "GET /drive/media-status": "get_drive_references says it",
  "GET /drive-public/:driveId/:fid/:name": "The public link of a file. read_drive_file reads it",
  "GET /content/public/collections/:collection": PUBLIC_SITE,
  "GET /content/public/collections/:collection/:slug{.+}": PUBLIC_SITE,
  "GET /content/public/docs/nav": PUBLIC_SITE,
  "GET /content/public/taxonomies/:taxonomy": PUBLIC_SITE,
  "GET /content/public/bylines/:slug": PUBLIC_SITE,
  "GET /content/public/search": PUBLIC_SITE,
};

/* ---------- What a client reads, and what is sent ---------- */

const KINDS: Record<string, Record<string, unknown>> = {
  text: { type: "string" },
  int: { type: "integer" },
  number: { type: "number" },
  bool: { type: "boolean" },
  texts: { type: "array", items: { type: "string" } },
  object: { type: "object" },
  objects: { type: "array", items: { type: "object" } },
};

/** One argument, from its short form. */
function argument(short: string): Record<string, unknown> {
  const at = short.indexOf(": ");
  const [kind, words] = at < 0 ? [short, ""] : [short.slice(0, at), short.slice(at + 2)];
  const plain = kind.replace(/~$/, "");
  const known = KINDS[plain] ?? { type: "string", enum: plain.split("|") };
  const type = plain === kind ? known : { ...known, type: [known["type"], "null"] };
  return words === "" ? type : { ...type, description: words };
}

const isRequired = (name: string): boolean => name.endsWith("!");
const bare = (name: string): string => name.replace(/!$/, "");
const partsOf = (path: string): string[] => [...path.matchAll(/:(\w+)/g)].map((m) => m[1]!);
/** A file's hash is worked out here, not asked for. */
const isAsked = (tool: RouteTool, part: string): boolean =>
  !(part === "hash" && tool.sends === "file");

/** The tool as tools/list describes it. */
export function metaOf(tool: RouteTool): McpToolMeta {
  const parts = partsOf(tool.path).filter((part) => isAsked(tool, part));
  const properties = Object.fromEntries([
    ...parts.map((part) => [
      part,
      { type: "string", ...(PARTS[part] ? { description: PARTS[part] } : {}) },
    ]),
    ...Object.entries(tool.args).map(([name, short]) => [bare(name), argument(short)]),
  ]) as Record<string, unknown>;
  const required = [
    ...parts.filter((part) => part !== "game"),
    ...Object.keys(tool.args).filter(isRequired).map(bare),
  ];
  return {
    name: tool.name,
    description: tool.description,
    inputSchema: { type: "object", properties, ...(required.length > 0 ? { required } : {}) },
    annotations: {
      readOnlyHint: tool.method === "GET",
      destructiveHint:
        tool.method === "DELETE" ||
        /^(delete|purge|send|finish|remove|release|drop)_/.test(tool.name),
    },
  };
}

/** What a value is in a query. */
const inQuery = (value: unknown): string =>
  typeof value === "string"
    ? value
    : typeof value === "object"
      ? JSON.stringify(value)
      : String(value);

export type Asked = { method: string; path: string; json: Record<string, unknown> | null };

/** The request a call makes, without the bytes of a file. Refuses an argument that the tool doesn't have, by its name. */
export function requestOf(tool: RouteTool, args: Record<string, unknown>): Asked | string {
  const names = Object.keys(tool.args).map(bare);
  const parts = partsOf(tool.path);
  const unknown = Object.keys(args).find((name) => !names.includes(name) && !parts.includes(name));
  if (unknown !== undefined) return `There is no argument ${unknown}.`;
  const values: Record<string, unknown> = { game: "grand-tale", ...args };
  const empty = parts.find((part) => typeof values[part] !== "string" || values[part] === "");
  if (empty !== undefined) return `${empty} is required.`;
  // A part can't be a way out of its route.
  if (parts.some((part) => /^\.{1,2}$/.test(String(values[part])))) return "That isn't an id.";
  const path = tool.path.replace(/:(\w+)/g, (_, part: string) =>
    encodeURIComponent(String(values[part])),
  );
  const query = new URLSearchParams();
  const json: Record<string, unknown> = {};
  for (const name of names) {
    const value = args[name];
    if (value === undefined) continue;
    if (tool.sends === "query" || tool.query.includes(name)) {
      if (value === null) continue;
      for (const one of Array.isArray(value) ? value : [value]) query.append(name, inQuery(one));
    } else json[name] = value;
  }
  const search = query.toString();
  return {
    method: tool.method,
    path: search === "" ? path : `${path}?${search}`,
    json: tool.sends === "json" ? json : null,
  };
}
