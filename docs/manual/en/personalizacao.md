# Customize the block page by group

!!! warning "Check agent compatibility"
    Windows agent 1.0.0 cannot display a custom page. Use a lab device with an agent that reports `block-page:v1` and a matching server and console. Older agents continue to enforce the web rules with their built-in page.

A block page can explain why access was denied and how to request a review. The group profile controls the text and appearance. The [web filter](dominios.md) still determines whether to block the domain.

## Prepare a sample for the Piloto group

1. Open **Settings → Block page**. Select the [test group](grupos.md) and check which devices use the profile. Record the current values for rollback.
2. Choose a short title and explain how to request a review. Use an approved organizational contact channel. Anyone who opens the page can see the text.
3. Check color contrast and message readability. If you include a logo, choose a PNG image you have permission to distribute.

<figure markdown="span">
![Block page editor with organization, contact, color, category and PNG fields beside the preview](../images/en/branding.png)
<figcaption>Example Labs uses the simulated Default group. Select your lab group before publishing. The preview uses a sample site and category.</figcaption>
</figure>

**Use RSM template** fills the draft with a preset for that organization. For another company, enter its own details. Write the message in the language your users read. Changing the console language leaves the message unchanged.

| Field in the `block_page` profile | Example | Limit or format |
| --- | --- | --- |
| Organization (`organization`) | IT Lab | 100 characters |
| Title (`title`) | Access blocked | 100 characters |
| Message (`message`) | Your group's policy restricts access to this domain. | 500 characters |
| Contact (`contact`) | Open a ticket in the support portal. | 160 characters |
| Footer (`footer`) | Network use policy | 160 characters |
| Primary and secondary colors (`primary_color`, `secondary_color`) | `#123254` and `#006ABF` | `#RRGGBB` |
| Logo (`logo_png`) | Organization PNG | Up to 48 KiB and 1024 × 512 pixels. The profile carries the PNG as Base64. |
| Show category (`show_category`) | Enabled | Displays the category when available. |

## Verify the result on the device

1. Select **Publish policy**, review the group and affected devices, then confirm. Check the published version and wait for the compatible agent to acknowledge it.
2. Open a fresh browser session and visit a lab domain that is already blocked. For HTTPS, verify trust in the local certificate authority. Check the domain, title, message, contact information, and colors.
3. To test category display, use a [category block](categorias.md). An explicit domain rule can produce a decision without a category.
4. Confirm that an allowed domain remains accessible and another group retains its previous page. The local page may return HTTP `200` even when the site is blocked. Check the content.

## Restore the previous page

Enter the saved values, or select **Restore OpenEMS defaults** if the profile previously used the standard page. Publish the policy and verify the new version on the device. Without custom settings, the preview uses the neutral OpenEMS page in English. If you added a block just for this test, remove that rule too and [verify the rollback](diagnostico.md).
