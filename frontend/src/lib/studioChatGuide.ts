/** Answers based on the studio's public website routes. */
export function studioChatGuide(message: string): string {
  const text = message.toLowerCase();
  if (/vastu|vashu|direction|north|south/.test(text)) {
    return 'Our Vastu Planner offers preliminary room-direction guidance at /vastu-planner. For a detailed plan review, contact the studio on WhatsApp at +91 84483 33561. Vastu guidance is traditional and does not replace professional architectural advice.';
  }
  if (/quote|price|cost|budget|estimate|pricing/.test(text)) {
    return 'You can request an estimate at /get-a-quote. Share your space type, approximate area and preferred finishes to help the studio prepare a quote. Final pricing depends on your project details.';
  }
  if (/book|consult|appointment|visit|meeting|schedule/.test(text)) {
    return 'Visit /consultation to request a consultation. You can also contact the studio at /contact to discuss an in-person visit in Greater Noida West.';
  }
  if (/location|address|where|area.*service|contact|phone|whatsapp|hours/.test(text)) {
    return 'Our studio is at Golden I, T3-841, Techzone 4, Greater Noida West, Delhi NCR. Call or WhatsApp +91 84483 33561. More contact details are at /contact.';
  }
  if (/project|portfolio|gallery|example/.test(text)) {
    return 'Explore our interior design projects at /projects. If you tell me which room you are planning, I can point you to the relevant services.';
  }
  if (/service|kitchen|bedroom|living|office|commercial|residential|design|renovat|furniture/.test(text)) {
    return 'Explore residential and commercial interiors, modular kitchens, bedrooms and other services at /services. You can also try the 2D and 3D designer at /interior-designer.';
  }
  if (/^(hi|hello|hey|good morning|good afternoon|good evening)[! .]*$/.test(text)) {
    return 'Hello! I can help you find our services, projects, quote form or consultation page. What are you planning for your space?';
  }
  return 'I can help you find services at /services, projects at /projects, quotes at /get-a-quote or consultations at /consultation. For a specific question, reach our team at /contact.';
}
