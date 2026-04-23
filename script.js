/**
 * script.js — Game content
 *
 * This is the only file you need to edit to change the game's content.
 * The engine in index.html reads from `gameData` and handles all rendering.
 *
 * Structure of each stage:
 *
 *   sender              — the person/role handing documents over
 *   receiver            — the person/role checking and approving them
 *
 *   receiver.responsibility
 *                       — one sentence describing what the receiver is trying
 *                         to do. Shown as a static note in the UI so the player
 *                         understands the receiver's needs without being told
 *                         which documents to send.
 *
 *   receiver.idleMessage
 *                       — what the receiver says before anything is sent
 *
 *   receiver.successMessage
 *                       — what the receiver says when all required items arrive
 *
 *   availableDocuments  — documents in the sender's stack at the start of this stage.
 *                         For stage 0: list every document the vendor has.
 *                         For later stages: list only the NEW documents this sender
 *                         adds themselves. Documents from the previous stage carry
 *                         forward automatically.
 *
 *   requiredDocuments   — IDs the receiver needs. Used by the engine for logic only —
 *                         never shown directly in the UI.
 *
 *   optionalDocuments   — accepted but not required (no gameplay effect yet)
 *
 *   missingMessages     — what the receiver says when a specific required item is absent.
 *                         Write as natural-language reactions describing the PROBLEM,
 *                         not the missing document by name. The engine concatenates
 *                         whichever messages apply.
 *
 *   blockedDocuments    — IDs of documents visible in the sender's stack that must NOT
 *                         be included in this handoff. If the player includes one, the
 *                         receiver pushes back and the handoff is rejected.
 *
 *   blockedMessages     — what the receiver says if a specific blocked document is
 *                         included. Explain WHY it doesn't belong here, in role-voice.
 */

const gameScenario = {
  vendor:    "TechSupply Ltd",
  amount:    "£8,400",
  situation: "TechSupply Ltd has delivered IT equipment to your offices and submitted an invoice for £8,400. They are waiting to be paid.",
  goal: "Guide the payment through three approval stages. Each person in the chain needs specific documents to do their job — send them what they need, and nothing more.",
};

const gameData = [

  // ── Stage 1: Vendor → Budget Holder ───────────────────────────────────────
  {
    id: "vendor_to_budget_holder",

    sender: {
      name:   "Vendor",
      avatar: "🏭",
      title:  "Vendor",
      note:   "TechSupply Ltd is requesting payment for IT equipment delivered last month. They have provided an invoice, bank details, a signed contract, and a copy of the purchase order.",
    },

    receiver: {
      name:   "Marcus",
      title:  "Budget Holder",
      avatar: "🧑‍💼",

      // Static note shown under Marcus's avatar — explains his role to the player
      responsibility: "I need to confirm the claim is legitimate and that we know where to send the money before I can approve anything.",

      // Spoken before the first send
      idleMessage: "Send over what you have and I'll take a look.",

      // Spoken when all required documents are present
      successMessage: "This is everything I need. I'm satisfied this is legitimate — I'll give it my approval.",

      // Used on the summary screen
      summary: "Checked that the invoice was genuine and that payment destination details were on file — without both, there's no way to verify what's being paid or where the money goes.",
    },

    // All documents the vendor has available to send.
    // Replace these with your real research documents.
    availableDocuments: [
      {
        id:          "invoice",
        label:       "Invoice",
        icon:        "🧾",
        description: "Vendor invoice for completed work",
      },
      {
        id:          "bank",
        label:       "Bank Details",
        icon:        "🏦",
        description: "Supplier payment details",
      },
      {
        id:          "contract",
        label:       "Contract",
        icon:        "📄",
        description: "Signed contract for services",
      },
      {
        id:          "po",
        label:       "Purchase Order",
        icon:        "📋",
        description: "Approved purchase order",
      },
    ],

    // Required by the engine — not shown in the UI
    requiredDocuments: ["invoice", "bank"],

    optionalDocuments: ["contract"],

    // Documents visible in the sender's stack that must NOT be included
    blockedDocuments: ["po"],

    // Describe the blocking problem — do not name the document
    missingMessages: {
      invoice: "I have no way to verify what I'm being asked to pay for. There's nothing here that tells me what the charge is.",
      bank:    "Even if I approve this, I don't know where the money would go. I need payment destination details.",
    },

    // Explain why the blocked document doesn't belong in this handoff
    blockedMessages: {
      po: "The purchase order is an internal document — I already have our copy on file. There's no need to include yours in this package.",
    },

    optionalMessages: {
      contract: "The contract is on file — I don't need it in the package to approve this payment.",
    },
  },


  // ── Stage 2: Budget Holder → Payment Preparer ─────────────────────────────
  {
    id: "budget_holder_to_preparer",

    sender: {
      name:   "Marcus",
      avatar: "🧑‍💼",
      title:  "Budget Holder",
      note:   "Marcus has reviewed the submission and is satisfied the claim is legitimate. He has added his approval sign-off to the package.",
    },

    receiver: {
      name:   "Sarah",
      title:  "Payment Preparer",
      avatar: "👩‍💻",

      responsibility: "I'm building the payment batch. I need to see what's being paid and confirm it has been properly authorised.",

      idleMessage: "Pass me the package when it's ready and I'll get it queued up.",

      successMessage: "Perfect — I can see what's being paid and it's been signed off. I'll get this into the payment run.",

      // Used on the summary screen
      summary: "Confirmed the payment had been formally authorised and built it into the payment batch — no invoice or sign-off means no payment entry can be created.",
    },

    // Only NEW documents Marcus adds himself.
    // Invoice and bank details carry forward automatically from stage 1.
    availableDocuments: [
      {
        id:          "approval",
        label:       "Approval Note",
        icon:        "✅",
        description: "Marcus's budget approval sign-off",
      },
    ],

    requiredDocuments: ["invoice", "approval"],

    optionalDocuments: [],

    blockedDocuments: ["bank"],

    missingMessages: {
      invoice:  "I can't build a payment entry without knowing what the payment is for. The original charge details are missing.",
      approval: "This hasn't been formally signed off. I can't queue a payment that nobody has authorised.",
    },

    blockedMessages: {
      bank: "Bank details go through the secure payment system directly — they shouldn't be passed around in document packages. Please remove them before sending this on.",
    },
  },


  // ── Stage 3: Payment Preparer → Payment Approver ──────────────────────────
  {
    id: "preparer_to_approver",

    sender: {
      name:   "Sarah",
      avatar: "👩‍💻",
      title:  "Payment Preparer",
      note:   "Sarah has prepared the payment batch file and added it to the package.",
    },

    receiver: {
      name:   "James",
      title:  "Payment Approver",
      avatar: "👨‍💼",

      responsibility: "I'm the last check before funds leave. I need to see the underlying claim and the prepared payment file before I'll sign off.",

      idleMessage: "I don't approve anything without reviewing it first. Let me know when the package is ready.",

      successMessage: "I've reviewed everything. The claim is valid and the payment has been prepared correctly — I'm authorising this now.",

      // Used on the summary screen
      summary: "Reviewed the original claim and the prepared payment file before authorising the release — the final check before money leaves the organisation.",
    },

    // Only NEW documents Sarah adds herself.
    // Invoice and approval note carry forward automatically from stage 2.
    availableDocuments: [
      {
        id:          "payment_run",
        label:       "Payment Run",
        icon:        "💳",
        description: "Prepared payment batch file",
      },
    ],

    requiredDocuments: ["invoice", "payment_run"],

    optionalDocuments: ["approval"],

    blockedDocuments: ["bank"],

    missingMessages: {
      invoice:     "I need to see what I'm authorising. There's nothing here showing me the underlying charge.",
      payment_run: "The payment hasn't been prepared yet. There's nothing for me to sign off on.",
    },

    blockedMessages: {
      bank: "Bank details are not part of the approval review — those are handled separately through the payment system. Take them out of this package.",
    },

    optionalMessages: {
      approval: "I can see the payment has been authorised — you don't need to include the approval note separately.",
    },
  },

];
