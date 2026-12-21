# Contributing

Start with the smallest fictional example that makes a result difficult to interpret. Describe the expected grouping, what happened instead, and which receipt or field changes the result. Include the browser or Node version. Never attach real customer data, account identifiers, provider exports or credentials.

Edit src/ rather than the generated pages. Add a regression case, run `node build.cjs` and `node test.cjs`, and include both updated HTML pages if they changed. Verify the demo still works offline. Avoid network requests and dependencies. Explain any change in classification priority.
