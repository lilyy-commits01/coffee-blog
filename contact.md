---
slug: contact
title: Contact Nes And Beans
description: Get in touch with the Nes And Beans editorial team.
intro: Questions, corrections, or a coffee story to share? Send us a note.
---

We welcome thoughtful questions, article corrections, and suggestions for
future guides. Please do not include sensitive personal information.

## Send us a message

Before publishing this form, create a free form at Formspree and replace
`YOUR_FORM_ID` in the form address below with the ID they provide. Until you
connect your own endpoint, the form will not deliver messages.

<form class="contact-form" action="https://formspree.io/f/YOUR_FORM_ID" method="post">
  <label for="contact-name">Your name</label>
  <input id="contact-name" name="name" type="text" autocomplete="name" required />
  <label for="contact-email">Email address</label>
  <input id="contact-email" name="email" type="email" autocomplete="email" required />
  <label for="contact-message">Your message</label>
  <textarea id="contact-message" name="message" rows="6" required></textarea>
  <button class="button button--dark" type="submit">Send message <span aria-hidden="true">→</span></button>
</form>
