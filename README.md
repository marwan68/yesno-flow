# Yes/No Flow
Visual AI decision workflows: React Flow, Inngest v4, OpenAI, shadcn, Next.js.

## Setup
Create the app next to the unzipped folder, then copy these files over it:

    npx create-next-app@latest my-flow --ts --tailwind --app --no-src-dir --import-alias "@/*"
    cd my-flow
    npm i @xyflow/react inngest openai
    npx shadcn@latest init -d
    npx shadcn@latest add button textarea
    cp -r ../yesno-flow/. .
    cp .env.example .env.local   # add your OPENAI_API_KEY

## Run (two terminals)
    npm run dev
    npx inngest-cli@latest dev -u http://localhost:3000/api/inngest

App: http://localhost:3000. Inngest dashboard: http://localhost:8288.

## How it works
- The node with no incoming edge starts the run.
- Each visit is one `step.run`; the model is restricted to YES or NO and the matching edge is followed.
- Failed steps retry twice, then you can retry from that node.
- Run state is held in memory (local development only). Add auth and storage before deploying.
- Workflows autosave in the browser. Select a node or edge and press Backspace to delete it.
