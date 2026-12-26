# Last Piece

**One piece short?** Last Piece turns a photo of the gap and a photo of the box into a paper repair. It works in your browser and keeps the photos on your device.

![Last Piece with a missing piece in a red train on a Japanese mountain railway](preview.png)

## Try it

Open **index.html** in a modern browser. Fit the loose piece by dragging or tapping it. Each of the 35 pieces turns over, starting at the repair. Tap the moon to use the gold piece and see the night train. Drag the tiny carriage under the picture to wind the journey backward or forward. Tap the moving landscape to take the piece out again.

With a keyboard, Tab to the picture and press Enter or Space. Arrow keys move the timeline. The player starts paused when your system requests reduced motion. Play starts it explicitly.

To work through a repair, choose **Try the sample**, tap the missing piece, choose **Choose artwork**, then **Match sample box**. Check the fit and download the print sheet. **Use gold paper** makes a decorative replacement if the original art is unavailable.

## Repair your own puzzle

1. Slip plain contrasting paper under one enclosed gap. Photograph it from directly above with two or three pieces visible on each side. Keep your phone parallel to the table.
2. Choose **Use my photo**. Tap inside the hole. Check every tab. Adjust color tolerance and edge size, or use Add and Erase. Zoom in for detail.
3. Photograph the corresponding part of the lid or poster. Keep it upright and include the area around the gap. Choose **Choose box photo**. Drag, resize or turn the recovered image. If necessary, select **Align with two points** and mark the same two landmarks in order on each picture.
4. Measure the horizontal width across the entire gap, including tabs. Enter that width in millimeters or inches. Choose Letter or A4. Each side can measure 3 to 78 mm (about 0.12 to 3.07 in). Changing the unit updates the summary and sheet labels while preserving the measured size.
5. Print the PDF at **100% / actual size**. Verify the printed 50 mm ruler. Test the outline first, then pick the best of the measured, 2% smaller and 2% larger patches. Glue the paper to card of matching thickness and trim it once dry.

The PNG is a transparent image for editing. Use the PDF to preserve the measured paper size.

## Give someone the last move

On the print screen, choose **Make a playable postcard**. Type a note, select **Preview** and then **Save postcard**. Open the downloaded HTML file in a browser. Tapping the picture fits the piece and reveals the note. Tap again to replay.

The railway sample plays a day or night crossing. Your own repair uses the visible area around the gap, your actual cutout and a burst of confetti. Check the picture before you share the file. The recipient gets the pixels shown in the preview and the note as plain text. The card works offline. Some mail clients block HTML attachments.

## What it can and cannot infer

The photo of the gap supplies the shape. A connected-color selection, edge cleanup and vector tracing create the outline. A local search compares the surrounding pixels against the box at different positions, sizes and rotations. The sample uses a digitally prepared puzzle and a rotated, rescaled copy of the illustration. There is no pre-entered match.

The match is an estimate. Repeated patterns, flat colors, different crops, glare and oblique photos can lead to a wrong match. A second pair of points helps with rotation and scaling. It cannot undo strong perspective distortion. Use the print outline to check real-world fit. A missing edge piece, multiple adjacent gaps and irregular viewing angles are outside the intended use.

## Run or publish

No package install, network service, API key, analytics or build step is required. Keep the files together. The sample image, DM Sans and Fraunces are included locally. On GitHub Pages deploy the main branch at the repository root. See [GitHub’s instructions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

- **app.js** runs the editor, local worker and photo controls.
- **shape.js** selects and traces the gap.
- **match.js** finds a translation, scale and rotation from nearby pixels.
- **print.js** generates the transparent piece, gold pattern and measured print sheet.
- **board.js** draws the sample jigsaw over the intact illustration.
- **crossing.js** draws the hillside, rolling stock, birds, lanterns, river highlights and falling leaves on a shared clock.
- **player.js** handles the animation, dragging, keyboard and timeline.
- **postcard.js** renders the note and builds a self-contained interactive card.

## Credits

Built with GPT-6.3 Astra. The original demo illustration, *Autumn Crossing*, was made with OpenAI image generation. The motion, lighting and night scene use browser canvas drawing code. DM Sans and Fraunces are bundled under the SIL Open Font License. Their license texts are in the assets folder.
