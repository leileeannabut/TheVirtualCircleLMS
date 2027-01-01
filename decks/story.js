/* 🔎 Story lessons: a lesson told as a mystery, one character all through a Suite. Used by decks/deck.js (and by the makers of the
   lesson's video, so the people look the same); styles in decks/story.css; checked by .github/scripts/story-lessons.mjs.
   The deck: "story": { "question": "<what the lesson answers at the end>", "clues": ["<one line each>"] }.
   Three more slide layouts, each with its notes like any other slide:
     scene   { art: { who, dark, day, mood, arm, screen }, place: "Manila · 11:40 PM", say: [{ who, text }], blocks }
     choose  { ask: "...", from: "<who is asking>", options: [{ text, ok, say }], guess: true|false }   guess: no answer is given yet
     write   { ask: "...", start: "...", done?: "<said when every light is green>", verb?: "sent|wrote", checks: [{ label, any: "<pattern>" }], model: "..." }   nothing typed is sent or saved
   and on any slide: "clue": <number> says which clue is found there. Its light turns green from that slide on.
   A list of cards with "tap": true shows the names first; a tap turns each card over. */
(function (root) {
    'use strict';
    const N = '#0f1b4d', Y = '#f5c451';
    const PEOPLE = {
        mia: { name: 'Mia', skin: '#d79f77', shade: '#c08760', hair: '#1f1a2b', top: '#5b3fc4', long: 1, headset: 1 },
        dana: { name: 'Dana', skin: '#a8714c', shade: '#8f5b39', hair: '#4a2b1c', top: '#17806d', long: 0, blazer: 1, day: 1 },
        liza: { name: 'Liza', skin: '#e0ad85', shade: '#c98f68', hair: '#5a2f22', top: '#d0577b', long: 0 },
        joan: { name: 'Joan', skin: '#f0c5a4', shade: '#d9a481', hair: '#b9803c', top: '#c2502f', long: 1, blazer: 1, day: 1 },
        grace: { name: 'Grace', skin: '#8a5a3c', shade: '#74492f', hair: '#8f8d99', top: '#8c3f63', long: 0, glasses: 1, day: 1 },
        maria: { name: 'Maria', skin: '#d9a67c', shade: '#c18c62', hair: '#3a2016', top: '#e08a3c', long: 1, day: 1 },
        voss: { name: 'Mr. Voss', skin: '#eec4a6', shade: '#d6a384', hair: '#4b4f5e', top: '#3b4a63', long: 0, crop: 1, blazer: 1, day: 1 },
        // the Mass Tort Suite: six boxes, six clients
        lisa: { name: 'Lisa', skin: '#f0c9a8', shade: '#d8ac86', hair: '#a5512e', top: '#3f7fb5', long: 1, day: 1 },
        reed: { name: 'Sgt. Reed', skin: '#c98d62', shade: '#ad744c', hair: '#6b6f78', top: '#5a6b3b', long: 0, crop: 1, day: 1 },
        ortiz: { name: 'Mr. Ortiz', skin: '#d3a077', shade: '#b98660', hair: '#cfd1d8', top: '#2f6f8f', long: 0, crop: 1, glasses: 1, day: 1 },
        tom: { name: 'Tom', skin: '#f2caa9', shade: '#d9ab88', hair: '#7a4a26', top: '#c9782e', long: 0, crop: 1, day: 1 },
        carol: { name: 'Carol', skin: '#dcaa82', shade: '#c28f68', hair: '#8c8794', top: '#7a5aa8', long: 0, day: 1 },
        elena: { name: 'Elena', skin: '#d3a077', shade: '#b98660', hair: '#2a1c1a', top: '#2f8f78', long: 1, day: 1 },
        harper: { name: 'Ms. Harper', skin: '#c98e63', shade: '#ab744c', hair: '#3a2420', top: '#1f6f78', long: 1, glasses: 1, day: 1 },
        jordan: { name: 'Jordan', skin: '#a8714a', shade: '#8d5b39', hair: '#201713', top: '#4a6fb0', long: 0, day: 1 },
        // the Lien Negotiator Suite
        walter: { name: 'Walter', skin: '#eec3a0', shade: '#d5a480', hair: '#d6d6dc', top: '#b8562f', long: 0, crop: 1, day: 1 },
        ben: { name: 'Ben', skin: '#9a6340', shade: '#7f4f31', hair: '#1c1615', top: '#d98b1f', long: 0, crop: 1, day: 1 },
        robert: { name: 'Mr. Hayes', skin: '#7f5236', shade: '#684129', hair: '#e2e2e6', top: '#4b6a94', long: 0, crop: 1, glasses: 1, day: 1 },
        marcy: { name: 'Marcy', skin: '#f1cbb0', shade: '#d9ad8f', hair: '#c2703a', top: '#3d9a8b', long: 0, day: 1 },
        // the Lien Verification Suite
        jane: { name: 'Jane', skin: '#dba67d', shade: '#c28b62', hair: '#6a2f2a', top: '#7b4fa3', long: 1, day: 1 },
        pike: { name: 'Mr. Pike', skin: '#f0c8a8', shade: '#d8ab89', hair: '#5b4633', top: '#56606e', long: 0, crop: 1, blazer: 1, day: 1 },
        // the Case Management Suite
        rosa: { name: 'Rosa', skin: '#c98f63', shade: '#ad7449', hair: '#2b1a12', top: '#d2553f', long: 1, day: 1 },
        john: { name: 'John', skin: '#eebf9b', shade: '#d3a07a', hair: '#8a5a2b', top: '#2f7f6a', long: 0, crop: 1, day: 1 },
        sloan: { name: 'Mr. Sloan', skin: '#f2cdb0', shade: '#d9ad8c', hair: '#3a3a42', top: '#8c2f39', long: 0, crop: 1, blazer: 1, day: 1 },
        theo: { name: 'Theo', skin: '#7a4c30', shade: '#613a23', hair: '#c9c9cf', top: '#e0a52a', long: 0, crop: 1, day: 1 },
        beck: { name: 'Mr. Beck', skin: '#e9b993', shade: '#cc9a73', hair: '#9b9ba3', top: '#3f5a8a', long: 0, crop: 1, day: 1 },
        webb: { name: 'Mr. Webb', skin: '#f3d3ba', shade: '#d8b296', hair: '#c27a3a', top: '#6f7fb8', long: 0, crop: 1, day: 1 },
        // the Health Insurance Subrogation Suite
        nina: { name: 'Nina', skin: '#e3b08a', shade: '#c89169', hair: '#6b2f1c', top: '#2f8f86', long: 1, day: 1 },
        norman: { name: 'Norman', skin: '#dba67d', shade: '#bf885f', hair: '#8d8d95', top: '#b5562f', long: 0, crop: 1, day: 1 },
        tess: { name: 'Tess', skin: '#f3d0b4', shade: '#d9b090', hair: '#e2b04a', top: '#5a3d8f', long: 0, blazer: 1, day: 1 },
        alvarez: { name: 'Mr. Alvarez', skin: '#b87b50', shade: '#9b623b', hair: '#e8e8ee', top: '#26466d', long: 0, crop: 1, day: 1 },
        // the Medical Summary and Demand Suite
        leo: { name: 'Leo', skin: '#e6b48f', shade: '#cb966f', hair: '#4a2c1c', top: '#e9e4da', long: 0, crop: 1, day: 1 },
        poppy: { name: 'Poppy', skin: '#ebbd9a', shade: '#d09d78', hair: '#7a4526', top: '#f2b632', long: 1, day: 1 },
        crane: { name: 'Mr. Crane', skin: '#efc9ac', shade: '#d3a888', hair: '#a9a9b2', top: '#4a5568', long: 0, crop: 1, glasses: 1, blazer: 1, day: 1 },
        okoye: { name: 'Dr. Okoye', skin: '#8a5a3a', shade: '#70462b', hair: '#1d1513', top: '#f4f6fa', long: 0, glasses: 1, day: 1 },
        // the Lemon Law Suite
        // Automation: Bright Path Tutoring
        priya: { name: 'Priya', skin: '#a9714b', shade: '#8c5a39', hair: '#17110f', top: '#e2703a', long: 1, blazer: 1, day: 1 },
        lee: { name: 'Mr. Lee', skin: '#efcfae', shade: '#d3ae8a', hair: '#14110f', top: '#7d8fb3', long: 0, day: 1 },
        ana: { name: 'Ana', skin: '#efcfae', shade: '#d3ae8a', hair: '#1a1412', top: '#f28fb0', long: 1, day: 1 },
        // Agentic AI: Bright Nest, a cleaning company
        dina: { name: 'Dana', skin: '#8d5a3c', shade: '#74472d', hair: '#1b1210', top: '#37a3a5', long: 0, crop: 1, day: 1 },
        whitlock: { name: 'Mrs. Whitlock', skin: '#f3d3bd', shade: '#d9b39b', hair: '#eceef2', top: '#9d86c9', long: 0, glasses: 1, day: 1 },
        // Customer Support: Nimbus, smart things for the home
        leona: { name: 'Leona', skin: '#6f4630', shade: '#583523', hair: '#15100e', top: '#d9445f', long: 0, crop: 1, blazer: 1, glasses: 1, day: 1 },
        bell: { name: 'Mr. Bell', skin: '#f0cdb2', shade: '#d6ae91', hair: '#dfe2e8', top: '#4c6b8a', long: 0, glasses: 1, day: 1 },
        joy: { name: 'Joy', skin: '#f0cdb2', shade: '#d6ae91', hair: '#8a5a2b', top: '#f2b632', long: 1, day: 1 },
        hank: { name: 'Hank', skin: '#e3b08c', shade: '#c79070', hair: '#6b6f7a', top: '#8c3b2e', long: 0, crop: 1, day: 1 },
        // E-commerce: Linden & Loom
        wren: { name: 'Wren', skin: '#f3d3bd', shade: '#d9b39b', hair: '#c0452b', top: '#6f8f5f', long: 1, day: 1 },
        milo: { name: 'Milo', skin: '#8d5a3c', shade: '#74472d', hair: '#1a1210', top: '#c98a2b', long: 0, crop: 1, day: 1 },
        selma: { name: 'Selma', skin: '#dca67c', shade: '#c08a61', hair: '#3a2218', top: '#5a57c9', long: 1, day: 1 },
        bea: { name: 'Bea', skin: '#cf9a6e', shade: '#b27f55', hair: '#2a1a14', top: '#efefef', long: 0, day: 1 },
        // Medical VA: Willow Bend, a therapy office
        drlin: { name: 'Dr. Lin', skin: '#efcfae', shade: '#d3ae8a', hair: '#16120f', top: '#7fb7a6', long: 0, blazer: 1, glasses: 1, day: 1 },
        marta: { name: 'Marta', skin: '#d3a077', shade: '#b8845c', hair: '#5a3420', top: '#c86f98', long: 1, day: 1 },
        gloria: { name: 'Gloria', skin: '#a9714b', shade: '#8c5a39', hair: '#cfd2da', top: '#3f6fb5', long: 0, day: 1 },
        // Medical scheduler: Cedar Street Family Medicine
        pam: { name: 'Pam', skin: '#edc6a5', shade: '#d2a684', hair: '#b9783f', top: '#3f8f8a', long: 0, glasses: 1, day: 1 },
        walt: { name: 'Walt', skin: '#efcaab', shade: '#d3ac8b', hair: '#e6e7ec', top: '#7a5a3c', long: 0, blazer: 1, day: 1 },
        drsosa: { name: 'Dr. Sosa', skin: '#b87b50', shade: '#9b623b', hair: '#2a1a14', top: '#f4f6fa', long: 1, blazer: 1, day: 1 },
        // Lien Negotiator 3: Maude, and the man with the ruler
        maude: { name: 'Maude', skin: '#8d5b3c', shade: '#744830', hair: '#cfd1d8', top: '#c2497a', long: 0, glasses: 1, day: 1 },
        grady: { name: 'Mr. Grady', skin: '#efc7a6', shade: '#d4a886', hair: '#a8a5a0', top: '#3e5c76', long: 0, crop: 1, glasses: 1, day: 1 },
        // Settlement Negotiation 2 and 3
        clyde: { name: 'Clyde', skin: '#d9a27a', shade: '#bd865f', hair: '#8b8a8f', top: '#a8452f', long: 0, crop: 1, day: 1 },
        bev: { name: 'Bev', skin: '#f0caae', shade: '#d6ab8c', hair: '#a3482e', top: '#2f7f86', long: 0, day: 1 },
        penny: { name: 'Penny', skin: '#c98d62', shade: '#ad724a', hair: '#2c1c14', top: '#e9b93f', long: 1, day: 1 },
        fayeh: { name: 'Faye', skin: '#c3875d', shade: '#a66c46', hair: '#33211a', top: '#55739c', long: 1, day: 1 },
        judgemoon: { name: 'Judge Moon', skin: '#f2d2b8', shade: '#d8b295', hair: '#dfe1e6', top: '#1f2430', long: 0, glasses: 1, day: 1 },
        // Business Law parts 2 and 3
        hazel: { name: 'Hazel', skin: '#c58a5f', shade: '#a86f47', hair: '#6b3a22', top: '#5c8a4a', long: 1, day: 1 },
        grubb: { name: 'Mr. Grubb', skin: '#f0c8a9', shade: '#d4a888', hair: '#b9bcc4', top: '#7d5a8c', long: 0, blazer: 1, day: 1 },
        cosmo: { name: 'Cosmo', skin: '#e0ac84', shade: '#c38e68', hair: '#1f1a1c', top: '#e88fa8', long: 0, glasses: 1, day: 1 },
        slade: { name: 'Mr. Slade', skin: '#8a5a3d', shade: '#6f452d', hair: '#17110f', top: '#2f5f8f', long: 0, crop: 1, blazer: 1, day: 1 },
        // Estate Planning part 3
        greta: { name: 'Greta', skin: '#f1cfb2', shade: '#d6af90', hair: '#c9ccd6', top: '#4d6b8f', long: 1, glasses: 1, day: 1 },
        curtis: { name: 'Curtis', skin: '#d9a681', shade: '#bb8662', hair: '#4a3426', top: '#3f6f5a', long: 0, crop: 1, day: 1 },
        pilarg: { name: 'Pilar', skin: '#b97f56', shade: '#9b6542', hair: '#1f1512', top: '#d9813f', long: 1, day: 1 },
        // Lean Six Sigma: Halfway Home Movers
        frankie: { name: 'Frankie', skin: '#e2b08a', shade: '#c69069', hair: '#8f3f22', top: '#e0752f', long: 0, crop: 1, day: 1 },
        moses: { name: 'Moses', skin: '#7a4c32', shade: '#613a24', hair: '#1a1310', top: '#3f78b5', long: 0, crop: 1, day: 1 },
        edith: { name: 'Edith', skin: '#f1cfb4', shade: '#d7b092', hair: '#dcdee5', top: '#7f9a4f', long: 0, glasses: 1, day: 1 },
        yara: { name: 'Yara', skin: '#c48c62', shade: '#a7714a', hair: '#241610', top: '#c24d7e', long: 1, day: 1 },
        // Systems Integrator: Bramble Event Rentals
        hattie: { name: 'Hattie', skin: '#8f5d3f', shade: '#754930', hair: '#1c1310', top: '#d9a032', long: 0, blazer: 1, day: 1 },
        viggo: { name: 'Viggo', skin: '#f2d0b6', shade: '#d8b093', hair: '#d9b46a', top: '#4a6c8c', long: 0, day: 1 },
        odalys: { name: 'Odalys', skin: '#d8a47d', shade: '#bb8660', hair: '#35201a', top: '#3f9a86', long: 1, glasses: 1, day: 1 },
        // Zapier: Muddy Paws, a dog-grooming shop
        clem: { name: 'Clem', skin: '#ecc19c', shade: '#d0a27c', hair: '#a8572e', top: '#5b8f4e', long: 0, crop: 1, day: 1 },
        rhea: { name: 'Rhea', skin: '#a66e48', shade: '#895636', hair: '#16100e', top: '#8d5bb8', long: 1, day: 1 },
        ngo: { name: 'Mr. Ngo', skin: '#efcda6', shade: '#d3ad84', hair: '#a5a8b2', top: '#4f7d9a', long: 0, glasses: 1, day: 1 },
        // Funnels, SEO and GEO: Slow River Pottery
        ingrid: { name: 'Ingrid', skin: '#f3d4bd', shade: '#d9b59c', hair: '#e3c27a', top: '#3f7f92', long: 1, day: 1 },
        tobias: { name: 'Tobias', skin: '#84543a', shade: '#6b402a', hair: '#1b1411', top: '#c96f3a', long: 0, glasses: 1, day: 1 },
        faye: { name: 'Faye', skin: '#e6b591', shade: '#ca9771', hair: '#5f3322', top: '#b5446b', long: 0, day: 1 },
        // Web & Tech Tools: Night Owl Bakery
        bram: { name: 'Bram', skin: '#eac09b', shade: '#cda07b', hair: '#7b4a2a', top: '#c9503f', long: 0, crop: 1, day: 1 },
        sveta: { name: 'Sveta', skin: '#f3d6c1', shade: '#d9b8a0', hair: '#2a2f45', top: '#5b6fd0', long: 1, glasses: 1, day: 1 },
        coco: { name: 'Coco', skin: '#7a4b31', shade: '#623923', hair: '#1a1110', top: '#f0b93a', long: 0, day: 1 },
        mrlund: { name: 'Mr. Lund', skin: '#f0cfb6', shade: '#d4b094', hair: '#c9ccd6', top: '#4f7f6b', long: 0, blazer: 1, day: 1 },
        // Real Estate VA: Quill & Bray Homes
        colette: { name: 'Colette', skin: '#8a563a', shade: '#704229', hair: '#1c1311', top: '#b45309', long: 1, blazer: 1, day: 1 },
        devan: { name: 'Dev', skin: '#b9805a', shade: '#9c6644', hair: '#17110f', top: '#3c6e8f', long: 0, glasses: 1, day: 1 },
        marisaq: { name: 'Marisa', skin: '#e6b895', shade: '#c9976f', hair: '#6a2f1e', top: '#5d7a4a', long: 1, day: 1 },
        philippa: { name: 'Philippa', skin: '#f2d0b6', shade: '#d6af91', hair: '#e4e4ea', top: '#b04a6e', long: 0, day: 1 },
        nasser: { name: 'Ms. Nasser', skin: '#c9926a', shade: '#ab754f', hair: '#211613', top: '#7d5fb8', long: 0, day: 1 },
        // Graphic Design: Wormhole Mini Golf
        gwen: { name: 'Gwen', skin: '#8a583b', shade: '#70452c', hair: '#1a1210', top: '#7ed957', long: 1, day: 1 },
        barnaby: { name: 'Barnaby', skin: '#eec3a2', shade: '#d2a482', hair: '#b04a24', top: '#5b4b9a', long: 0, crop: 1, day: 1 },
        dolores: { name: 'Dolores', skin: '#d5a077', shade: '#b8835b', hair: '#d5d7df', top: '#3c4454', long: 0, glasses: 1, day: 1 },
        perry: { name: 'Perry', skin: '#f0cbae', shade: '#d6ac8c', hair: '#7d5a3a', top: '#2f6fa0', long: 0, crop: 1, day: 1 },
        // Workers’ Compensation: Vega Law, and a pier
        vega: { name: 'Ms. Vega', skin: '#b07a52', shade: '#935f3c', hair: '#221713', top: '#27506b', long: 1, blazer: 1, day: 1 },
        ziggy: { name: 'Ziggy', skin: '#eec3a0', shade: '#d2a27e', hair: '#c9743a', top: '#e8b23a', long: 0, crop: 1, day: 1 },
        gwenda: { name: 'Gwenda', skin: '#f0cdb0', shade: '#d6ad8c', hair: '#dcdce2', top: '#2f8f8a', long: 0, glasses: 1, day: 1 },
        pettibone: { name: 'Mr. Pettibone', skin: '#8b5b3e', shade: '#6f452d', hair: '#3a3a40', top: '#6b6f86', long: 0, crop: 1, blazer: 1, glasses: 1, day: 1 },
        // Insurance VA: Sunny Umbrella Insurance
        delphine: { name: 'Delphine', skin: '#9c6644', shade: '#805033', hair: '#231712', top: '#e9b23c', long: 1, blazer: 1, day: 1 },
        ferris: { name: 'Ferris', skin: '#f1cdb3', shade: '#d6ae92', hair: '#c56a35', top: '#4f86a8', long: 0, glasses: 1, day: 1 },
        augie: { name: 'Augie', skin: '#dba680', shade: '#be8963', hair: '#3b2a20', top: '#5d9150', long: 0, crop: 1, day: 1 },
        pettigrew: { name: 'Mrs. Pettigrew', skin: '#f2d3be', shade: '#d8b49d', hair: '#e4e0ee', top: '#b06aa8', long: 0, glasses: 1, day: 1 },
        // Criminal Defense: Thorne Defense
        thorne: { name: 'Ms. Thorne', skin: '#8a5a3c', shade: '#70462d', hair: '#2a1c18', top: '#3b3f63', long: 0, blazer: 1, glasses: 1, day: 1 },
        dario: { name: 'Dario', skin: '#cf9a70', shade: '#b27e56', hair: '#1f1613', top: '#4f6f9a', long: 0, crop: 1, day: 1 },
        pilar: { name: 'Pilar', skin: '#d3a077', shade: '#b6825b', hair: '#5a3a2c', top: '#b0506a', long: 1, day: 1 },
        ruben: { name: 'Ruben', skin: '#a86f4a', shade: '#8b5838', hair: '#8f9098', top: '#5f7a52', long: 0, crop: 1, day: 1 },
        tully: { name: 'Mr. Tully', skin: '#eec7a6', shade: '#d2a683', hair: '#dadbe0', top: '#6b5a48', long: 0, crop: 1, glasses: 1, day: 1 },
        // Property & Airbnb Management: Porchlight Stays & Rentals
        vonda: { name: 'Vonda', skin: '#d9a07a', shade: '#bb815c', hair: '#b8481f', top: '#1f7a6d', long: 1, glasses: 1, day: 1 },
        opal: { name: 'Opal', skin: '#6f432c', shade: '#573320', hair: '#2a1a14', top: '#e0a526', long: 0, day: 1 },
        mack: { name: 'Mack', skin: '#f0c8a8', shade: '#d2a682', hair: '#c9a35a', top: '#7a3b2e', long: 0, day: 1 },
        mrfitch: { name: 'Mr. Fitch', skin: '#f3d6bf', shade: '#d8b598', hair: '#9a9a9f', top: '#2f4a7a', long: 0, glasses: 1, blazer: 1, day: 1 },
        eustace: { name: 'Eustace', skin: '#a66e48', shade: '#895637', hair: '#dedbd3', top: '#8a2f4d', long: 0, day: 1 },
        // Project Management: Tiny Windmill Mini Golf
        saskia: { name: 'Saskia', skin: '#e3b594', shade: '#c7977a', hair: '#8a4b2a', top: '#3e8e7e', long: 1, day: 1 },
        mungo: { name: 'Mungo', skin: '#eac4a6', shade: '#cfa587', hair: '#b9a48c', top: '#c9542f', long: 0, crop: 1, day: 1 },
        zora: { name: 'Zora', skin: '#7d4f35', shade: '#643d28', hair: '#1a1210', top: '#f0c33c', long: 0, glasses: 1, day: 1 },
        tolliver: { name: 'Mr. Tolliver', skin: '#f0cfb8', shade: '#d6b097', hair: '#dad8d4', top: '#35558c', long: 0, crop: 1, glasses: 1, blazer: 1, day: 1 },
        // Video Editing: Second Wind, a bicycle repair shop
        marnie: { name: 'Marnie', skin: '#b67a51', shade: '#99603a', hair: '#2a1a14', top: '#e0592f', long: 0, crop: 1, day: 1 },
        hollis: { name: 'Hollis', skin: '#6f4630', shade: '#573422', hair: '#17110f', top: '#4aa6a0', long: 0, glasses: 1, day: 1 },
        birdie: { name: 'Birdie', skin: '#f2d0b5', shade: '#d8b193', hair: '#e9eaf0', top: '#d94f86', long: 0, glasses: 1, day: 1 },
        gideon: { name: 'Gideon', skin: '#e4b48e', shade: '#c79570', hair: '#4a3222', top: '#4b5f8c', long: 0, blazer: 1, day: 1 },
        // Podcast Management: Tuttle and Daughter, clock repairs
        augusta: { name: 'Augusta', skin: '#7a4c33', shade: '#613a25', hair: '#cdd0d8', top: '#a63f4f', long: 0, blazer: 1, glasses: 1, day: 1 },
        clive: { name: 'Clive', skin: '#f1ceb3', shade: '#d6af91', hair: '#c9a064', top: '#5f8a63', long: 0, glasses: 1, day: 1 },
        lorna: { name: 'Lorna', skin: '#d9a67f', shade: '#bc8862', hair: '#3a231a', top: '#3f74b0', long: 1, day: 1 },
        // Employment Law: Lockhart Law, and Warmly Cards
        lockhart: { name: 'Ms. Lockhart', skin: '#7d4f34', shade: '#643d27', hair: '#1b1412', top: '#7a2f4f', long: 0, blazer: 1, glasses: 1, day: 1 },
        cordelia: { name: 'Cordelia', skin: '#f1cfb3', shade: '#d7af92', hair: '#b9bac2', top: '#8a6bb0', long: 1, day: 1 },
        chipperfield: { name: 'Mr. Chipperfield', skin: '#efc4a2', shade: '#d3a380', hair: '#a8652f', top: '#e0785a', long: 0, crop: 1, day: 1 },
        tamsin: { name: 'Tamsin', skin: '#c08a61', shade: '#a2704b', hair: '#3a2218', top: '#3f8f86', long: 1, glasses: 1, day: 1 },
        // Social Security Disability: Merriweather Law, and Osgood the piano mover
        merriweather: { name: 'Ms. Merriweather', skin: '#e9bd98', shade: '#cc9b74', hair: '#8a3b22', top: '#2f6f6a', long: 1, blazer: 1, glasses: 1, day: 1 },
        osgood: { name: 'Osgood', skin: '#8a5a3c', shade: '#6f462d', hair: '#6d6a68', top: '#c98a2b', long: 0, crop: 1, day: 1 },
        clementine: { name: 'Clementine', skin: '#9b6846', shade: '#7e5236', hair: '#241815', top: '#e06f8b', long: 1, day: 1 },
        galloway: { name: 'Dr. Galloway', skin: '#f2cdb0', shade: '#d8ab8b', hair: '#c9c4bb', top: '#e8eef2', long: 0, crop: 1, blazer: 1, glasses: 1, day: 1 },
        // Bankruptcy: Larkin Bankruptcy Law
        larkin: { name: 'Ms. Larkin', skin: '#eec6a4', shade: '#d2a581', hair: '#7d3f28', top: '#2f6672', long: 1, blazer: 1, day: 1 },
        winnie: { name: 'Winnie', skin: '#7e5036', shade: '#653e28', hair: '#1c1411', top: '#5f9ea0', long: 0, day: 1 },
        cyrus: { name: 'Cyrus', skin: '#c9956b', shade: '#ac7951', hair: '#77787f', top: '#a8623a', long: 0, crop: 1, day: 1 },
        josephine: { name: 'Josephine', skin: '#f0ceb0', shade: '#d5ae8d', hair: '#c8cad2', top: '#7b5f9e', long: 0, glasses: 1, day: 1 },
        // Property Damage
        sol: { name: 'Sol', skin: '#6f4630', shade: '#583523', hair: '#17110f', top: '#4f7fc0', long: 0, crop: 1, day: 1 },
        joyb: { name: 'Joy', skin: '#d9a47e', shade: '#bd8762', hair: '#231712', top: '#e0a23c', long: 1, day: 1 },
        hale: { name: 'Ms. Hale', skin: '#e8bd97', shade: '#cba07a', hair: '#4a4f5c', top: '#6b2f4f', long: 0, blazer: 1, day: 1 },
        andre: { name: 'Andre', skin: '#8d5a3c', shade: '#74472d', hair: '#15100d', top: '#d96a3c', long: 0, crop: 1, glasses: 1, day: 1 },
        // Social media, websites, leads
        marco: { name: 'Marco', skin: '#e0ab80', shade: '#c48e63', hair: '#2a1a12', top: '#3f9c8f', long: 0, day: 1 },
        dee: { name: 'Dee', skin: '#7d4d34', shade: '#653b26', hair: '#1a1210', top: '#e08a3c', long: 0, crop: 1, day: 1 },
        finch: { name: 'Dr. Finch', skin: '#f0cfb2', shade: '#d6af8f', hair: '#9aa0ae', top: '#9cc7e6', long: 0, blazer: 1, glasses: 1, day: 1 },
        nadiay: { name: 'Nadia', skin: '#c99068', shade: '#ab744e', hair: '#3a2016', top: '#9a6fc4', long: 1, day: 1 },
        theod: { name: 'Theo', skin: '#ecc6a4', shade: '#cfa682', hair: '#c1763a', top: '#4d5870', long: 0, glasses: 1, day: 1 },
        tomc: { name: 'Tom', skin: '#e9be9b', shade: '#cda07b', hair: '#6d5a48', top: '#2f7fb0', long: 0, day: 1 },
        mchen: { name: 'Maria', skin: '#efcda8', shade: '#d4ad86', hair: '#171213', top: '#c2453f', long: 0, blazer: 1, day: 1 },
        beth: { name: 'Beth', skin: '#f2d2ba', shade: '#d8b196', hair: '#b5543a', top: '#5a8a4a', long: 1, day: 1 },
        // Bookkeeping: Fern and Oak, a flower shop
        lila: { name: 'Lila', skin: '#d8a37c', shade: '#ba8660', hair: '#7a3e22', top: '#6fa05a', long: 1, day: 1 },
        sam: { name: 'Sam', skin: '#a56f4b', shade: '#89583a', hair: '#1b1411', top: '#e6b94a', long: 0, crop: 1, day: 1 },
        mrshale: { name: 'Mrs. Hale', skin: '#ecc5a2', shade: '#cfa57f', hair: '#d9dbe2', top: '#a24a6c', long: 0, glasses: 1, day: 1 },
        // Real Estate Law: 18 Willow Lane
        lenao: { name: 'Lena', skin: '#c68b62', shade: '#a8724c', hair: '#2b1a12', top: '#e0785a', long: 1, day: 1 },
        samk: { name: 'Sam', skin: '#e8bd98', shade: '#cb9b75', hair: '#b9bcc6', top: '#4c7a8a', long: 0, day: 1 },
        mswebb: { name: 'Ms. Webb', skin: '#8d5a3b', shade: '#74472d', hair: '#1d1411', top: '#3d4b6e', long: 0, crop: 1, glasses: 1, day: 1 },
        hankt: { name: 'Hank', skin: '#efc9a6', shade: '#d3a682', hair: '#8a6a4a', top: '#7f8f5a', long: 0, day: 1 },
        // Getting the records
        bernice: { name: 'Bernice', skin: '#7d4e33', shade: '#653d27', hair: '#c9cbd3', top: '#5b7fa8', long: 0, glasses: 1, day: 1 },
        // Career Upskill: Mia, before her first client
        barlow: { name: 'Mr. Barlow', skin: '#f0cdb0', shade: '#d4a988', hair: '#a9adb8', top: '#54657e', long: 0, glasses: 1, day: 1 },
        quinn: { name: 'Ms. Quinn', skin: '#7a4a30', shade: '#633a25', hair: '#1a1210', top: '#c9843a', long: 1, day: 1 },
        markd: { name: 'Mark', skin: '#d9a47e', shade: '#bd8761', hair: '#3a2a20', top: '#3f6b57', long: 0, day: 1 },
        // Calendar and Business Law
        mariav: { name: 'Maria', skin: '#c98d63', shade: '#ab734b', hair: '#241612', top: '#2f5d7c', long: 1, glasses: 1, day: 1 },
        oscar: { name: 'Oscar', skin: '#b87a52', shade: '#9b6340', hair: '#2a2422', top: '#e9e4d8', long: 0, day: 1 },
        duarte: { name: 'Ms. Duarte', skin: '#dcab84', shade: '#c08f68', hair: '#4a2c20', top: '#5a3f73', long: 1, day: 1 },
        // US Immigration Law
        amara: { name: 'Ms. Amara', skin: '#8a5a3c', shade: '#6f452c', hair: '#1d1613', top: '#7a2e3f', long: 1, glasses: 1, day: 1 },
        danny: { name: 'Danny', skin: '#c4885e', shade: '#a66d46', hair: '#1f1a18', top: '#3f6b4f', long: 0, day: 1 },
        celia: { name: 'Celia', skin: '#d09a70', shade: '#b27d55', hair: '#241712', top: '#d9822b', long: 1, day: 1 },
        marcus: { name: 'Marcus', skin: '#7d5138', shade: '#633d29', hair: '#17120f', top: '#35507a', long: 0, day: 1 },
        karim: { name: 'Karim', skin: '#c48d64', shade: '#a6724c', hair: '#201a17', top: '#5b6b3a', long: 0, glasses: 1, day: 1 },
        // Estate Planning
        estelle: { name: 'Estelle', skin: '#edc7a4', shade: '#d3a783', hair: '#dcdce0', top: '#8a3f5c', long: 0, glasses: 1, day: 1 },
        prior: { name: 'Mr. Prior', skin: '#d8a47c', shade: '#ba8560', hair: '#5b5b60', top: '#2f3f52', long: 0, day: 1 },
        dot: { name: 'Dot', skin: '#c08a60', shade: '#a26d47', hair: '#bdbdc4', top: '#3f7a74', long: 1, day: 1 },
        // Family Law
        ferrer: { name: 'Ms. Ferrer', skin: '#d6a27a', shade: '#b8845e', hair: '#5a3526', top: '#2f6f6a', long: 1, day: 1 },
        claire: { name: 'Claire', skin: '#edc6a5', shade: '#d2a684', hair: '#8a5a38', top: '#7f8fb0', long: 1, day: 1 },
        otis: { name: 'Otis', skin: '#7a4e36', shade: '#603b28', hair: '#d0d0d4', top: '#4a6fa5', long: 0, glasses: 1, day: 1 },
        neil: { name: 'Neil', skin: '#9a6748', shade: '#7d5037', hair: '#1f1816', top: '#6a6f78', long: 0, day: 1 },
        nora: { name: 'Nora', skin: '#e8bd98', shade: '#cb9d79', hair: '#a34a2a', top: '#3d5c42', long: 1, day: 1 },
        russ: { name: 'Russell', skin: '#e2b48d', shade: '#c4956f', hair: '#6b5a48', top: '#8a4b34', long: 0, day: 1 },
        // Intellectual Property Law
        abara: { name: 'Mr. Abara', skin: '#6f4630', shade: '#573423', hair: '#181311', top: '#30475e', long: 0, glasses: 1, day: 1 },
        juniper: { name: 'Juniper', skin: '#efc9a8', shade: '#d4aa87', hair: '#c0572f', top: '#4f8a5b', long: 1, day: 1 },
        bo: { name: 'Bo', skin: '#d3a077', shade: '#b5825b', hair: '#3a2a22', top: '#c9a13b', long: 0, day: 1 },
        wes: { name: 'Wes', skin: '#a8734f', shade: '#8b5c3d', hair: '#231a16', top: '#5a3d2b', long: 0, day: 1 },
        gil: { name: 'Gil', skin: '#e3b792', shade: '#c5987a', hair: '#8c8c92', top: '#466d8f', long: 0, glasses: 1, day: 1 },
        dumont: { name: 'Mrs. Dumont', skin: '#9c6a4a', shade: '#7f5338', hair: '#c9c9cf', top: '#b3372f', long: 0, day: 1 },
        // Law Firm Communication
        halloran: { name: 'Ms. Halloran', skin: '#f0cfb0', shade: '#d5b08e', hair: '#5a2f22', top: '#2f5d62', long: 1, glasses: 1, day: 1 },
        kowalski: { name: 'Mr. Kowalski', skin: '#ecc5a3', shade: '#cfa582', hair: '#d9d9de', top: '#7a3b3b', long: 0, day: 1 },
        wanda: { name: 'Wanda', skin: '#efcaab', shade: '#d3ac8b', hair: '#c9a46a', top: '#6f8fbf', long: 0, day: 1 },
        // Executive Assistant and Personal Assistant
        bernard: { name: 'Bernard', skin: '#8a5a3e', shade: '#6e452e', hair: '#e6e6ea', top: '#37474f', long: 0, blazer: 1, day: 1 },
        ruth: { name: 'Ruth', skin: '#f0cdaf', shade: '#d5ae8d', hair: '#8c8c92', top: '#5d7a4a', long: 1, glasses: 1, day: 1 },
        arturo: { name: 'Mr. Reyes', skin: '#b98259', shade: '#9c6a45', hair: '#c9ccd3', top: '#5a7d4f', long: 0, day: 1 },
        nadia: { name: 'Nadia', skin: '#cf9a6e', shade: '#b27f55', hair: '#1f1512', top: '#c8506a', long: 1, day: 1 },
        calloway: { name: 'Ms. Calloway', skin: '#f0cdb2', shade: '#d6ae91', hair: '#a9552c', top: '#2b4a6f', long: 0, blazer: 1, glasses: 1, day: 1 },
        hugo: { name: 'Hugo', skin: '#dca67c', shade: '#c08a61', hair: '#2d2320', top: '#3a6b52', long: 0, crop: 1, day: 1 },
        luz: { name: 'Luz', skin: '#d3a077', shade: '#b8845c', hair: '#2a1a14', top: '#f3a53c', long: 1, day: 1 },
        // Recruitment & HR: Button & Bark, a dog day care
        odette: { name: 'Odette', skin: '#7a4a32', shade: '#613a26', hair: '#d3d5dd', top: '#9d2f5f', long: 0, blazer: 1, glasses: 1, day: 1 },
        gus: { name: 'Gus', skin: '#efc9a8', shade: '#d3a987', hair: '#c4c6ce', top: '#c9782e', long: 0, crop: 1, day: 1 },
        ines: { name: 'Ines', skin: '#cf9a6e', shade: '#b27f55', hair: '#2a1712', top: '#2f8f78', long: 1, day: 1 },
        rex: { name: 'Rex', skin: '#e9bd97', shade: '#cc9c75', hair: '#7a4826', top: '#3f5fa8', long: 0, crop: 1, day: 1 },
        tansy: { name: 'Tansy', skin: '#f0c9a8', shade: '#d5aa88', hair: '#b5543a', top: '#5a8a4a', long: 1, day: 1 },
    };
    // head and shoulders, 300 x 330
    function person(who, o) {
        const p = PEOPLE[who] || PEOPLE.mia, mood = (o || {}).mood || 'calm', arm = (o || {}).arm;
        const mouth = { happy: '<path d="M130 152q20 20 40 0z" fill="#fff" stroke="#8a4a34" stroke-width="4" stroke-linejoin="round"/>', worried: '<path d="M134 160q16-12 32 0" stroke="#8a4a34" stroke-width="5" stroke-linecap="round"/>', calm: '<path d="M134 153q16 10 32 0" stroke="#8a4a34" stroke-width="5" stroke-linecap="round"/>' }[mood];
        const brows = mood === 'worried' ? '<path d="M112 108l22-8M188 108l-22-8"' : '<path d="M112 104q11-7 22-1M166 103q11-6 22 1"';
        const eyes = mood === 'happy' ? `<path d="M114 124q10-11 20 0M166 124q10-11 20 0" stroke="${p.hair}" stroke-width="5" stroke-linecap="round"/>` : `<g class="st-eyes"><circle cx="124" cy="122" r="6.5" fill="#1d1420"/><circle cx="176" cy="122" r="6.5" fill="#1d1420"/><circle cx="126" cy="120" r="2" fill="#fff"/><circle cx="178" cy="120" r="2" fill="#fff"/></g>`;
        return `<g fill="none">
            ${p.crop ? `<path d="M90 112c-4-50 24-76 60-76s64 26 60 76v14H90z" fill="${p.hair}"/>` : p.long ? `<path d="M76 120c0-62 32-92 74-92s74 30 74 92c0 44 8 74 16 104H60c8-30 16-60 16-104z" fill="${p.hair}"/>` : `<path d="M82 118c-4-56 30-88 68-88s72 32 68 88c0 24-4 40-12 52H94c-8-12-12-28-12-52z" fill="${p.hair}"/>`}
            <path d="M126 176h48v44h-48z" fill="${p.shade}"/>
            <path d="M30 330c0-74 30-106 84-116q36 26 72 0c54 10 84 42 84 116z" fill="${p.top}"/>
            ${p.blazer ? '<path d="M114 214l36 54 36-54 14 5-50 111-50-111z" fill="#fff"/><path d="M106 215l-10 32 24 10 30 73M194 215l10 32-24 10-30 73" stroke="#0f5c4e" stroke-width="6" stroke-linejoin="round"/>' : `<path d="M112 214q38 34 76 0" stroke="#fff" stroke-opacity=".55" stroke-width="7"/>`}
            <ellipse cx="150" cy="122" rx="54" ry="64" fill="${p.skin}"/>
            ${p.crop ? `<path d="M95 104c0-34 24-54 55-54s55 20 55 54c-8-18-20-26-36-28-26-2-58 0-74 28z" fill="${p.hair}"/>` : `<path d="M94 116c2-44 28-64 58-64 34 0 54 24 54 64-26-4-48-18-60-38-10 20-28 34-52 38z" fill="${p.hair}"/>`}
            ${brows} stroke="${p.hair}" stroke-width="5" stroke-linecap="round"/>${eyes}
            <path d="M150 126q-7 12 2 14" stroke="${p.shade}" stroke-width="4" stroke-linecap="round"/>
            <circle cx="108" cy="142" r="9" fill="#e8836a" opacity=".3"/><circle cx="192" cy="142" r="9" fill="#e8836a" opacity=".3"/>${mouth}
            ${p.glasses ? `<g stroke="${N}" stroke-width="5"><circle cx="124" cy="123" r="18"/><circle cx="176" cy="123" r="18"/><path d="M142 121q8-6 16 0"/></g>` : ''}
            ${p.headset ? `<path d="M88 126c-6-62 24-100 62-100s68 38 62 100" stroke="${Y}" stroke-width="9"/><rect x="78" y="110" width="20" height="38" rx="10" fill="${Y}"/><rect x="202" y="110" width="20" height="38" rx="10" fill="${Y}"/><path d="M88 146q2 28 38 30" stroke="${Y}" stroke-width="6" stroke-linecap="round"/><circle cx="130" cy="176" r="7" fill="${N}"/>` : ''}
            ${arm === 'phone' ? `<path d="M262 326q24-52-10-84" stroke="${p.top}" stroke-width="42" stroke-linecap="round"/><circle cx="248" cy="226" r="20" fill="${p.skin}"/><rect x="232" y="164" width="38" height="72" rx="8" fill="#0a1028"/><rect x="236" y="169" width="30" height="60" rx="4" fill="#dfeaff" class="st-glow"/>` : ''}
            ${arm === 'wave' ? `<path d="M262 326q26-60 8-112" stroke="${p.top}" stroke-width="42" stroke-linecap="round"/><g class="st-wave"><circle cx="266" cy="190" r="22" fill="${p.skin}"/><path d="M256 178l-6-22M266 174l0-25M276 178l7-22" stroke="${p.skin}" stroke-width="10" stroke-linecap="round"/></g>` : ''}</g>`;
    }
    // the person at their desk, 900 x 760. dark: a brownout, with only the phone's light
    function room(a, uid) {
        a = a || {}; const who = a.who || 'mia', law = ['dana', 'grace', 'voss', 'harper'].includes(who), home = who === 'joan', office = law || home, day = a.day != null ? a.day : !!(PEOPLE[who] || {}).day, dark = !!a.dark, id = 'st' + (uid || Math.random().toString(36).slice(2, 7));
        const wall = home ? '#d5ecdf' : day ? '#f7e3bd' : who === 'liza' ? '#3a2a5e' : '#27336f', low = home ? '#b5d9c5' : day ? '#edcf9a' : who === 'liza' ? '#2d1f4d' : '#1f2a5e', arm = a.arm || (dark ? 'phone' : '');
        const sky = day ? '<rect x="600" y="70" width="220" height="250" fill="#a9d8ff"/><circle cx="760" cy="130" r="30" fill="#ffe08a"/><path d="M600 320v-70h40v-50h46v80h44v-46h50v36h40v50z" fill="#7aa7d6"/>'
            : '<rect x="600" y="70" width="220" height="250" fill="#0b1238"/><path d="M778 112a30 30 0 1 0 14 48 36 36 0 0 1-14-48z" fill="#ffe9a8"/><g fill="#fff" class="st-stars"><circle cx="630" cy="110" r="3"/><circle cx="670" cy="150" r="2.5"/><circle cx="706" cy="96" r="3"/><circle cx="650" cy="200" r="2"/></g><path d="M600 320v-54h36v-40h50v60h40v-34h54v28h40v40z" fill="#1b265c"/>' + (dark ? '' : '<g fill="#ffd977"><rect x="646" y="240" width="9" height="11"/><rect x="664" y="258" width="9" height="11"/><rect x="742" y="268" width="9" height="11"/><rect x="790" y="292" width="9" height="11"/></g>');
        const deco = home ? '<rect x="86" y="90" width="170" height="130" rx="6" fill="#fff" stroke="#8a5a2b" stroke-width="10"/><path d="M112 196v-44l59-42 59 42v44z" fill="#f5c451"/><path d="M102 156l69-50 69 50" stroke="#c2502f" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" fill="none"/><rect x="158" y="162" width="26" height="34" fill="#8a5a2b"/><path d="M66 300h210" stroke="#8a5a2b" stroke-width="14"/><path d="M92 294v-40h44v40zM200 294l-8-34h50l-8 34z" fill="#c2502f"/><path d="M217 260q-24-24-16-48 20 12 16 48zM217 260q22-20 30-40-30 4-30 40z" fill="#3f8f63"/>'
            : law ? '<rect x="86" y="90" width="150" height="110" rx="6" fill="#fff" stroke="#b98a3d" stroke-width="10"/><path d="M116 126h90M116 146h90M136 166h50" stroke="#c9b58c" stroke-width="7" stroke-linecap="round"/><path d="M60 300h210" stroke="#b98a3d" stroke-width="14"/><path d="M76 224h22v70H76zM102 214h26v80h-26zM132 230h20v64h-20zM158 218h28v76h-28z" fill="#8c4a3a"/><path d="M102 214h26v80h-26zM190 236h22v58h-22z" fill="#2c5f8a"/>'
            : '<path d="M66 280h210" stroke="#6f5bd6" stroke-width="14"/><rect x="86" y="206" width="52" height="68" rx="5" fill="#f5c451"/><rect x="92" y="212" width="40" height="56" fill="#fff"/><path d="M196 274l-8-36h46l-8 36z" fill="#d97757"/><path d="M211 238q-26-26-18-56 22 14 18 56zM211 238q24-22 34-46-34 4-34 46z" fill="#4aa574"/><path d="M80 130h150" stroke="#8f7bf0" stroke-width="5"/><path d="M96 130l10 24 10-24zM136 130l10 24 10-24zM176 130l10 24 10-24z" fill="#f5c451"/>';
        const lamp = office || who === 'maria' ? '' : `<path d="M742 620v-128l-52-66" stroke="#c9b9ff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M650 438l38-44 40 34-26 34z" fill="${Y}"/>${dark ? '' : `<path d="M660 450l-90 170h230l-98-158z" fill="#ffe9a8" opacity=".18"/>`}<rect x="710" y="612" width="64" height="12" rx="6" fill="#c9b9ff"/>`;
        const papers = law ? '<g><rect x="640" y="560" width="170" height="20" rx="3" fill="#fff"/><rect x="630" y="578" width="176" height="20" rx="3" fill="#f1e6cf"/><rect x="644" y="596" width="168" height="22" rx="3" fill="#fff"/><rect x="636" y="540" width="170" height="20" rx="3" fill="#f1e6cf"/></g>' : '';
        return `<svg class="st-room${dark ? ' dark' : ''}" viewBox="0 0 900 760" role="img" aria-label="${esc((PEOPLE[who] || PEOPLE.mia).name + (dark ? ' in the dark, lit by a phone' : ' at a desk'))}">
            <defs><clipPath id="${id}c"><rect width="900" height="760" rx="46"/></clipPath><radialGradient id="${id}g" gradientUnits="userSpaceOnUse" cx="585" cy="440" r="430"><stop offset="0" stop-color="#050a22" stop-opacity="0"/><stop offset=".35" stop-color="#050a22" stop-opacity=".35"/><stop offset="1" stop-color="#050a22" stop-opacity=".9"/></radialGradient></defs>
            <g clip-path="url(#${id}c)"><rect width="900" height="760" fill="${wall}"/><rect y="470" width="900" height="290" fill="${low}"/>
            ${sky}<path d="M600 70h220v250H600zM710 70v250M600 195h220" fill="none" stroke="${day ? '#fff' : '#8f7bf0'}" stroke-width="12"/>${deco}${lamp}
            <g transform="translate(228 186) scale(1.4)">${person(who, { mood: a.mood || (dark ? 'worried' : 'calm'), arm })}</g>
            <rect y="622" width="900" height="138" fill="${day ? '#a8703f' : '#4a3a9c'}"/><rect y="622" width="900" height="14" fill="${day ? '#c48a54' : '#6f5bd6'}"/>${papers}
            <g><path d="M300 520q0-14 14-14h250q14 0 14 14v132H300z" fill="${dark ? '#141b40' : '#dfe4f7'}"/><circle cx="439" cy="580" r="13" fill="${dark ? '#28315f' : '#a9b3da'}"/><path d="M272 650h334l14 22H258z" fill="${dark ? '#1c2450' : '#b9c2e4'}"/></g>
            ${office ? '' : '<path d="M120 640v-40h56v40q0 12-12 12h-32q-12 0-12-12z" fill="#fff"/><path d="M176 608q20 0 20 14t-20 14" stroke="#fff" stroke-width="7" fill="none"/>'}
            ${dark ? `<rect width="900" height="760" fill="url(#${id}g)" class="st-dark"/>` : ''}</g></svg>`;
    }
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const nameOf = (w) => (PEOPLE[w] || {}).name || w;

    // the clue lights at the foot of every slide of a story lesson
    function lights(deck, i, closed) {   // closed: this slide's question isn't answered yet
        const cl = (deck.story || {}).clues; if (!cl) return '';
        const at = cl.map((_, k) => deck.slides.findIndex((s) => s.clue === k + 1)), on = (x) => x >= 0 && (x < i || (x === i && !closed)), got = at.filter(on).length;
        return `<div class="st-lights" role="img" aria-label="${got} of ${cl.length} clues found"><span>Clues</span>${at.map((x) => `<i class="${on(x) ? 'on' : ''}${x === i ? ' new' : ''}"></i>`).join('')}</div>`;
    }
    const clue = (deck, s) => (s.clue && deck.story ? `<p class="st-clue"><b>🔎 Clue ${s.clue} found</b>${esc(deck.story.clues[s.clue - 1])}</p>` : '');

    function sceneBody(s, block) {
        const say = (s.say || []).map((m, k) => `<div class="st-msg ${m.who === 'mia' ? 'me' : ''}" style="--i:${k}"><small>${esc(nameOf(m.who))}</small>${esc(m.text)}</div>`).join('');
        return `<div class="st-scene"><div class="st-art">${room(s.art)}${s.place ? `<b class="st-place">${esc(s.place)}</b>` : ''}</div>
            <div class="st-tell">${(s.blocks || []).map(block).join('')}${say ? `<div class="st-chat">${say}</div>` : ''}</div></div>`;
    }
    // picks: what this learner chose on this slide during this visit
    function chooseBody(s, picked) {
        const o = s.options || [], done = picked != null, mine = done ? o[picked] : null, right = o.find((x) => x.ok);
        const say = !done ? '' : s.guess ? `<div class="st-say guess" role="status"><b>Guess saved.</b> ${esc(mine.say || 'Keep it in mind. The answer comes near the end.')}</div>`
            : `<div class="st-say ${mine.ok ? 'ok' : 'no'}" role="status"><b>${mine.ok ? '✓ Good call.' : 'Not this time.'}</b> ${esc(mine.say || '')}${!mine.ok && right && right.say ? ` <span>Better: “${esc(right.text.replace(/[.”]+$/, ''))}.” ${esc(right.say)}</span>` : ''}</div>`;
        return `<div class="st-choose"><div class="st-who"><svg class="st-face" viewBox="40 14 220 220" aria-hidden="true">${person(s.from || 'mia', { mood: !done || s.guess ? 'calm' : mine.ok ? 'happy' : 'worried' })}</svg><p class="st-ask">${s.from ? `<small>${esc(nameOf(s.from))} writes</small>` : ''}${esc(s.ask)}</p></div>
            <div class="st-opts n${o.length}">${o.map((x, k) => `<button type="button" class="st-opt${!done ? '' : s.guess ? (k === picked ? ' mine' : '') : x.ok ? ' right' : k === picked ? ' wrong' : ''}" data-act="1" data-st="${k}"${done ? ' disabled' : ''}><i>${'ABCD'[k]}</i><span>${esc(x.text)}</span></button>`).join('')}</div>
            <div class="st-after">${say || `<p class="st-hint">${s.guess ? 'Take a guess. There is no wrong answer yet.' : 'Choose one.'}</p>`}${done ? '<button type="button" class="sl-go st-on" data-act="1" data-st="on">Go on &rarr;</button>' : ''}</div></div>`;
    }
    const test = (s, text) => (s.checks || []).map((c) => new RegExp(c.any, 'i').test(text));
    function writeBody(s, w) {
        w = w || {}; const got = test(s, w.text || ''), all = got.every(Boolean);
        return `<div class="st-write"><p class="st-ask">${esc(s.ask)}</p><div class="st-desk"><div class="st-phone"><small>To: ${esc(nameOf(s.to || 'dana'))}</small>
            <textarea data-act="1" data-st-text="1" maxlength="900" aria-label="Your message" placeholder="${esc(s.start || 'Type your message')}">${esc(w.text || '')}</textarea></div>
            <div class="st-checks"><ul>${(s.checks || []).map((c, k) => `<li class="${got[k] ? 'ok' : ''}">${esc(c.label)}</li>`).join('')}</ul>
            <p class="st-done" role="status">${all ? esc(s.done || 'Your client can go back to work. That is the whole job of this message.') : ''}</p>
            <button type="button" class="st-model" data-act="1" data-st="model">${w.model ? 'Hide' : 'See'} the one Mia ${s.verb || 'sent'}</button>${w.model ? `<p class="st-sent">${esc(s.model)}</p>` : ''}</div></div></div>`;
    }
    const api = { PEOPLE, person, room, lights, clue, sceneBody, chooseBody, writeBody, test, LAYOUTS: ['scene', 'choose', 'write'] };
    if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.VCStory = api;
})(typeof window !== 'undefined' ? window : globalThis);
