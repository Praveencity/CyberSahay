# Homepage motion

`StoryShowcase.js` renders one illustrative conversation and its complaint draft.
`ExampleDocument` uses the same example at the end of the page. Both are HTML.
They never create a complaint or call the assistant.

On larger screens, CSS keeps the hero in view while its short runway scrolls.
`useHomepageMotion.js` maps that distance to a GSAP timeline from 0 to 1.
The hero gives way to the same demo, then details move from the message to
measured positions in the summary. The conversation makes room for the draft
and its review actions. Scrolling backward runs the same steps in reverse.

Independent, unpinned timelines handle the topic stack, language mask, and final
assembly. Guide cards use a native horizontal gallery with ordinary buttons.
A resize observer refreshes measurements when the header or translated text
changes. GSAP cleans up inline styles when the route or motion preference changes.
On small screens, reduced-motion displays, or without JavaScript, the example
reads in order and every language stays visible.
