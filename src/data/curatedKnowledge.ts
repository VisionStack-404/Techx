import type {
  BriefingArchive,
  LearningModule,
  NotificationItem,
  TechStory,
  TechTool,
  TrendingItem,
} from '../types/techpulse';

export const IMAGE_ASSETS = {
  heroAi: '/src/assets/images/hero_ai_architecture_1796878785825.jpg',
  devTools: '/src/assets/images/thumb_developer_tools_1796878786535.jpg',
  cloudInfra: '/src/assets/images/thumb_cloud_infra_1796878786162.jpg',
  roboticsHw: '/src/assets/images/thumb_robotics_hardware_1796878785931.jpg',
  indiaTech: '/src/assets/images/thumb_india_tech_1796878786582.jpg',
  defaultAvatar: '/src/assets/images/avatar_tech_reader_1796878788055.jpg',
};

export const CURATED_STORIES: TechStory[] = [
  {
    id: 'story-mcp-agent-interop',
    headline: 'Open Standard for Tool-Calling AI Agents Gains Multi-Vendor SDK Support',
    category: 'AI Agents',
    topicGroup: 'AI',
    cardType: 'breaking_announcement',
    importanceLevel: 'high',
    isBreaking: true,
    isTrending: true,
    dataOrigin: 'curated_reference',
    publisher: 'Model Context Protocol Working Group',
    publishedAt: '2026-12-09T14:30:00Z',
    readingTimeMinutes: 4,
    corroboratingSourcesCount: 4,
    evidenceStatus: 'Primary Source Confirmed',
    thumbnailUrl: IMAGE_ASSETS.heroAi,
    shortSummary:
      'Major AI SDKs and cloud developer toolchains have converged on a unified JSON-RPC transport and schema specification for connecting language models to local files, databases, and external APIs.',
    whyItMatters:
      'Instead of writing bespoke glue adapters for every model provider and IDE, developers can expose a single capability server that works across compliant agent clients.',
    whatHappened:
      'Maintainers across TypeScript, Python, and Go agent frameworks published aligned schema specifications for tool discovery, capability negotiation, and scoped permission prompts.',
    technicalExplanation:
      'The protocol separates an AI host client from lightweight tool servers using typed JSON-RPC 2.0 messages over stdio or Streamable HTTP. Servers declare deterministic JSON Schemas for tools, read-only resources, and prompt templates.',
    howItWorks:
      '1. The host opens a session and sends an initialize capability handshake.\n2. The server returns available tool schemas and resource URIs.\n3. When the model emits a structured tool call, the host validates arguments against the schema, prompts for user approval if scoped, and forwards execution to the server.',
    industryImpact:
      'Reduces integration duplication for SaaS vendors, enterprise data teams, and IDE plugin authors while establishing clearer security boundaries around tool execution.',
    whatToLearn:
      'Learn JSON Schema validation, JSON-RPC message framing, least-privilege token scoping for agent tools, and how structured outputs prevent malformed function calls.',
    practicalApplications: [
      'Connecting coding assistants safely to read-only staging databases and CI logs',
      'Standardizing internal enterprise retrieval connectors across multiple LLM providers',
      'Building testable local developer tools with deterministic input/output contracts',
    ],
    limitations: [
      'Tool descriptions consume context-window tokens when dozens of servers are mounted simultaneously',
      'Cross-server authorization delegation in multi-tenant cloud deployments still requires careful OAuth scoping',
    ],
    relatedIds: ['story-kv-cache-arxiv', 'story-ebpf-observability'],
    entities: {
      companies: ['Anthropic', 'OpenAI', 'Google', 'Microsoft'],
      technologies: ['JSON-RPC 2.0', 'JSON Schema', 'Streamable HTTP', 'OAuth 2.1'],
      models: ['Tool-Calling LLMs'],
      researchTopics: ['Agentic Interoperability', 'Structured Tool Execution'],
    },
    claims: [
      'Unified tool discovery eliminates per-provider wrapper duplication',
      'Transport layer supports both local stdio subprocesses and remote HTTP streams',
      'Human-in-the-loop approval remains enforced by the host runtime',
    ],
    sources: [
      {
        sourceName: 'Model Context Protocol Specification',
        sourceType: 'official',
        url: 'https://modelcontextprotocol.io/specification',
        publishedAt: '2026-12-09T14:00:00Z',
        claimSummary: 'Core specification defining JSON-RPC lifecycle, tools, and security considerations.',
      },
      {
        sourceName: 'GitHub MCP TypeScript SDK',
        sourceType: 'documentation',
        url: 'https://github.com/modelcontextprotocol/typescript-sdk',
        publishedAt: '2026-12-09T14:15:00Z',
        claimSummary: 'Reference TypeScript server and client SDK implementation.',
      },
      {
        sourceName: 'Hacker News Engineering Thread',
        sourceType: 'community',
        url: 'https://news.ycombinator.com',
        publishedAt: '2026-12-09T15:10:00Z',
        claimSummary: 'Developers compare context bloat tradeoffs when connecting many tool servers.',
        contradictionNote: 'Community engineers note that large tool lists can degrade routing accuracy without dynamic tool filtering.',
      },
    ],
    originalUrl: 'https://modelcontextprotocol.io/specification',
    explanationsByLevel: {
      simple: {
        summary:
          'Think of this like USB-C for AI apps: instead of building a custom plug for every AI assistant, developers build one connector that works everywhere.',
        whatHappened:
          'AI tool builders agreed on a shared standard so AI assistants can safely read files, search docs, or trigger developer tools using the same format.',
        technicalExplanation:
          'A small helper program (server) lists what actions it can perform using simple rules, and the AI app asks permission before running them.',
        howItWorks:
          'When you ask an AI assistant to inspect a codebase or check a ticket, it sends a standardized request to the connector and receives structured data back.',
        whatToLearn:
          'Start by understanding REST APIs, JSON data structures, and why user permission prompts matter when AI tools access your files.',
      },
      technical: {
        summary:
          'A shared JSON-RPC 2.0 specification standardizes how LLM hosts discover and invoke external tools, resources, and prompt templates across vendors.',
        whatHappened:
          'Major agent SDKs adopted aligned tool-discovery and Streamable HTTP transport specifications.',
        technicalExplanation:
          'Tool servers advertise capabilities via tools/list with JSON Schema definitions. The host runtime brokers model tool calls and enforces authorization boundaries.',
        howItWorks:
          'Capability negotiation happens at session startup; tool invocations pass validated arguments and return typed content blocks.',
        whatToLearn:
          'Study JSON Schema, Zod validation in TypeScript, stdio vs SSE/Streamable HTTP transports, and prompt-injection defenses for tool outputs.',
      },
      advanced: {
        summary:
          'Decoupling host orchestration from capability providers via typed JSON-RPC 2.0 enables composable, auditable multi-tool agent topologies with explicit trust boundaries.',
        whatHappened:
          'Cross-vendor alignment on capability negotiation, OAuth 2.1 resource indicators, and stateful Streamable HTTP sessions.',
        technicalExplanation:
          'By isolating tool execution in separate processes or remote resource servers, hosts can enforce sandbox policies, rate limits, and token audience checks independently of model weights.',
        howItWorks:
          'Session initialization negotiates protocol versions and roots; dynamic tool-set updates trigger notifications/tools/list_changed while hosts mitigate context bloat via semantic tool routing.',
        whatToLearn:
          'Examine OAuth 2.1 Dynamic Client Registration, capability-based security, and latency amortization across multi-turn agent loops.',
      },
    },
  },
  {
    id: 'story-kv-cache-arxiv',
    headline: 'Sub-Linear KV Cache Eviction Cuts Long-Context Inference Memory by 60% in Benchmarks',
    category: 'Research and Innovation',
    topicGroup: 'Research',
    cardType: 'ai_research',
    importanceLevel: 'high',
    isBreaking: false,
    isTrending: true,
    dataOrigin: 'curated_reference',
    publisher: 'arXiv cs.LG',
    publishedAt: '2026-12-09T09:15:00Z',
    readingTimeMinutes: 5,
    corroboratingSourcesCount: 2,
    evidenceStatus: 'Primary Source Confirmed',
    thumbnailUrl: IMAGE_ASSETS.heroAi,
    shortSummary:
      'Researchers demonstrate an attention-sink-aware eviction policy that retains high-salience key-value pairs during 128k-token decoding with minimal accuracy degradation.',
    whyItMatters:
      'Memory bandwidth and VRAM capacity—not raw FLOPs—are the main bottleneck when serving long-context LLMs to concurrent users.',
    whatHappened:
      'A pre-print released on arXiv introduces a lightweight scoring heuristic computed directly during prefill to prune redundant middle-layer key-value states.',
    technicalExplanation:
      'Autoregressive transformers cache Key and Value tensors for every past token across all attention heads, causing memory usage to grow linearly with sequence length and batch size.',
    howItWorks:
      'During generation, the runtime tracks cumulative attention weights across recent query windows, keeps initial sink tokens and recent local windows intact, and evicts low-attention middle tokens per head.',
    industryImpact:
      'Allows smaller GPU clusters to serve larger concurrent batch sizes for codebase analysis, document synthesis, and multi-turn agents.',
    whatToLearn:
      'Understand the difference between compute-bound prefill and memory-bandwidth-bound decode phases in transformer inference.',
    practicalApplications: [
      'Serving 64k–128k context models on single-node 24GB–80GB GPUs',
      'Reducing time-between-tokens latency in interactive coding assistants',
    ],
    limitations: [
      'Needle-in-a-haystack retrieval of rare, unreferenced tokens mid-document can still drop if evicted prematurely',
      'Requires custom attention kernel hooks (e.g., FlashAttention / PagedAttention integration)',
    ],
    relatedIds: ['story-mcp-agent-interop', 'story-semiconductor-hbm'],
    entities: {
      companies: ['University Research Labs', 'vLLM Contributors'],
      technologies: ['PagedAttention', 'FlashAttention', 'KV Cache Compression'],
      models: ['Autoregressive Transformers'],
      researchTopics: ['Efficient Inference', 'Long-Context Attention'],
    },
    claims: [
      'Memory footprint during 128k decode drops substantially compared to full FP16 KV caching',
      'Attention sink tokens remain critical for numerical stability',
    ],
    sources: [
      {
        sourceName: 'arXiv Computer Science (cs.LG)',
        sourceType: 'research',
        url: 'https://arxiv.org/list/cs.LG/recent',
        publishedAt: '2026-12-09T09:00:00Z',
        claimSummary: 'Preprint detailing attention-score-guided KV eviction benchmarks.',
      },
      {
        sourceName: 'vLLM Project Documentation',
        sourceType: 'documentation',
        url: 'https://docs.vllm.ai',
        publishedAt: '2026-12-09T09:15:00Z',
        claimSummary: 'Reference architecture for PagedAttention memory management.',
      },
    ],
    originalUrl: 'https://arxiv.org/list/cs.LG/recent',
    explanationsByLevel: {
      simple: {
        summary:
          'AI models normally remember every word in a conversation inside expensive GPU memory. Researchers found a smart way to forget filler words while keeping key facts.',
        whatHappened:
          'A new research paper showed how AI servers can cut memory usage by more than half when reading very long documents.',
        technicalExplanation:
          'Instead of storing full memory notes for every single word, the system keeps the most important sentences and recent context.',
        howItWorks:
          'As the AI reads, it scores which earlier words it actually looks back at, and safely clears out the ones it ignores.',
        whatToLearn:
          'Learn why GPU memory (VRAM) often limits AI speed more than raw processor speed.',
      },
      technical: {
        summary:
          'Selective KV-cache eviction retains attention sinks and high-salience tokens per head, slashing VRAM overhead for 128k-token inference.',
        whatHappened:
          'Benchmark evaluations confirm high retention on reasoning tasks while cutting KV memory linearly.',
        technicalExplanation:
          'Standard decoding reads the full K/V cache from HBM at every token step. Evicting low-weight entries shrinks HBM traffic.',
        howItWorks:
          'Per-head eviction budgets preserve initial sink tokens, a sliding local window, and top-k heavy hitters.',
        whatToLearn:
          'Explore KV cache math: 2 * layers * heads * head_dim * seq_len * bytes_per_param.',
      },
      advanced: {
        summary:
          'Head-heterogeneous KV budget allocation paired with cumulative attention scoring reduces decode HBM bandwidth pressure without retraining weights.',
        whatHappened:
          'Empirical ablations isolate retrieval vs. aggregation heads to avoid pruning multi-hop reasoning bridges.',
        technicalExplanation:
          'By classifying heads into local-syntactic and global-retrieval patterns during prefill, the allocator preserves full caches only where entropy demands it.',
        howItWorks:
          'Integrates atop block-table allocators (PagedAttention) using asynchronous block compaction kernels.',
        whatToLearn:
          'Study Grouped-Query Attention (GQA), FP8 KV quantization, and arithmetic intensity ceilings on modern accelerators.',
      },
    },
  },
  {
    id: 'story-ebpf-observability',
    headline: 'Zero-Instrumentation Kubernetes Observability Shifts Toward Kernel-Level eBPF Probes',
    category: 'Cloud Computing',
    topicGroup: 'Cloud',
    cardType: 'developer_tool',
    importanceLevel: 'standard',
    isBreaking: false,
    isTrending: true,
    dataOrigin: 'curated_reference',
    publisher: 'CNCF Cloud Native Blog',
    publishedAt: '2026-12-08T17:45:00Z',
    readingTimeMinutes: 4,
    corroboratingSourcesCount: 3,
    evidenceStatus: 'Independently Corroborated',
    thumbnailUrl: IMAGE_ASSETS.cloudInfra,
    shortSummary:
      'Production platform teams are adopting eBPF-based OpenTelemetry collectors to capture HTTP, gRPC, and SQL latency directly from the Linux kernel without modifying application code.',
    whyItMatters:
      'Eliminating language-specific SDK sidecars cuts memory overhead and ensures uniform distributed traces across polyglot Go, Rust, Python, and Java microservices.',
    whatHappened:
      'OpenTelemetry eBPF instrumentation projects reached wider production readiness for Linux 6.x kernels, supporting encrypted TLS tracing via user-space uprobes.',
    technicalExplanation:
      'eBPF programs attach safely to kernel socket events and user-space SSL library symbols, streaming structured span telemetry to OpenTelemetry collectors.',
    howItWorks:
      'The Linux kernel verifier checks bytecode safety before loading the probe; ring buffers pass request/response timings to a node-level daemonset.',
    industryImpact:
      'Lowers observability onboarding friction for legacy services and reduces observability agent CPU tax across large Kubernetes clusters.',
    whatToLearn:
      'Understand Linux kernel vs user space, OpenTelemetry trace context propagation, and how DaemonSets operate in Kubernetes.',
    practicalApplications: [
      'Debugging tail latency in third-party binaries where source code cannot be recompiled',
      'Monitoring DNS failures and TCP retransmits across multi-zone cloud clusters',
    ],
    limitations: [
      'Requires privileged node capabilities (`CAP_BPF`, `CAP_SYS_ADMIN` or `CAP_PERFMON`) and Linux kernel >= 5.15',
      'Deep application-level business attributes still require explicit OpenTelemetry SDK spans',
    ],
    relatedIds: ['story-supply-chain-cve'],
    entities: {
      companies: ['CNCF', 'Grafana Labs', 'Cilium'],
      technologies: ['eBPF', 'OpenTelemetry', 'Kubernetes', 'Linux Kernel'],
      models: [],
      researchTopics: ['Zero-Code Observability', 'Kernel Telemetry'],
    },
    claims: [
      'Kernel probes capture network and TLS metadata without modifying application binaries',
      'Explicit business context still benefits from application-level spans',
    ],
    sources: [
      {
        sourceName: 'CNCF Blog',
        sourceType: 'official',
        url: 'https://www.cncf.io/blog/',
        publishedAt: '2026-12-08T17:00:00Z',
        claimSummary: 'Overview of eBPF zero-code instrumentation adoption in CNCF projects.',
      },
      {
        sourceName: 'OpenTelemetry Documentation',
        sourceType: 'documentation',
        url: 'https://opentelemetry.io/docs/',
        publishedAt: '2026-12-08T17:30:00Z',
        claimSummary: 'OpenTelemetry eBPF collector integration patterns.',
      },
    ],
    originalUrl: 'https://www.cncf.io/blog/',
    explanationsByLevel: {
      simple: {
        summary:
          'Instead of adding monitoring libraries inside every microservice, engineers can now watch network traffic safely from the operating system itself.',
        whatHappened:
          'Cloud teams are using a Linux feature called eBPF to automatically see which services are slow or failing.',
        technicalExplanation:
          'A tiny verified program runs inside Linux and watches network calls as they leave each container.',
        howItWorks:
          'One lightweight agent per server observes all apps on that machine and sends clean timing charts to dashboards.',
        whatToLearn:
          'Learn the basics of Linux containers, HTTP latency percentiles (p95/p99), and OpenTelemetry.',
      },
      technical: {
        summary:
          'eBPF uprobes and kprobes allow OpenTelemetry DaemonSets to capture L7 HTTP/gRPC/SQL spans across polyglot services with minimal overhead.',
        whatHappened:
          'Zero-instrumentation eBPF agents gained broader support for Go, Rust, and OpenSSL TLS inspection.',
        technicalExplanation:
          'Programs compiled to eBPF bytecode pass the kernel verifier and read socket buffers and TLS read/write calls via ring buffers.',
        howItWorks:
          'A single DaemonSet per Kubernetes node correlates container cgroup IDs with Pod metadata and exports OTLP spans.',
        whatToLearn:
          'Study Linux cgroups, eBPF maps/ringbuf, and how W3C Trace Context headers work.',
      },
      advanced: {
        summary:
          'Combining kprobes, sockops, and user-space TLS uprobes enables unified kernel-to-application observability without per-runtime memory inflation.',
        whatHappened:
          'Production deployments demonstrate sub-2% CPU overhead while tracking encrypted east-west microservice traffic.',
        technicalExplanation:
          'Trace context correlation across async runtimes (Tokio, Go goroutines) relies on thread/coroutine ID tracking inside eBPF hash maps.',
        howItWorks:
          'Kernel-verified CO-RE (Compile Once – Run Everywhere) BTF binaries adapt across kernel versions.',
        whatToLearn:
          'Explore libbpf, CO-RE BTF relocations, and async context propagation challenges in eBPF.',
      },
    },
  },
  {
    id: 'story-india-sovereign-ai',
    headline: 'Indian AI Ecosystem Accelerates Multilingual Voice Models & Digital Public Infrastructure Integration',
    category: 'Indian Technology Ecosystem',
    topicGroup: 'Industry',
    cardType: 'industry_update',
    importanceLevel: 'high',
    isBreaking: false,
    isTrending: true,
    dataOrigin: 'curated_reference',
    publisher: 'IndiaAI & Bengaluru Engineering Digest',
    publishedAt: '2026-12-08T11:20:00Z',
    readingTimeMinutes: 4,
    corroboratingSourcesCount: 3,
    evidenceStatus: 'Independently Corroborated',
    thumbnailUrl: IMAGE_ASSETS.indiaTech,
    shortSummary:
      'Startups and national research consortia across Bengaluru, Hyderabad, and Chennai are releasing compact Indic speech-to-speech models built to run affordably over mobile networks for UPI and citizen services.',
    whyItMatters:
      'Voice-first interfaces in 22+ regional languages unlock software access for hundreds of millions of non-English-first users across India.',
    whatHappened:
      'Indian AI labs and open-research initiatives expanded open-weight Indic speech datasets and low-latency edge ASR/TTS pipelines integrated with public APIs.',
    technicalExplanation:
      'Code-mixed speech (e.g., Hinglish, Tanglish) breaks standard English-centric tokenizers; new models use phonetic byte-pair tokenizers and quantized acoustic codecs.',
    howItWorks:
      'Streaming WebRTC or quantized on-device ASR converts regional dialect speech to intent tokens, invokes structured UPI/ONDC workflows, and synthesizes natural voice responses.',
    industryImpact:
      'Drives engineering demand in India for speech ML, low-latency inference optimization, and multilingual evaluation benchmarks.',
    whatToLearn:
      'Explore Indic tokenizer efficiency, automatic speech recognition (ASR) WER metrics, and Digital Public Infrastructure (DPI) API patterns.',
    practicalApplications: [
      'Voice-assisted merchant onboarding and payment confirmation in regional languages',
      'Agricultural and healthcare advisory helplines powered by verified knowledge bases',
    ],
    limitations: [
      'Dialectal variation across rural regions still causes higher error rates compared to urban accents',
      'Standardized evaluation benchmarks for code-switched multi-turn dialogue remain evolving',
    ],
    relatedIds: ['story-mcp-agent-interop'],
    entities: {
      companies: ['Sarvam AI', 'AI4Bharat (IIT Madras)', 'Bhashini'],
      technologies: ['Indic ASR/TTS', 'Digital Public Infrastructure', 'ONDC', 'UPI'],
      models: ['Multilingual Speech Models'],
      researchTopics: ['Low-Resource Speech', 'Code-Mixed Tokenization'],
    },
    claims: [
      'Code-mixed speech models require specialized tokenizers to avoid excessive token inflation',
      'Compact quantized models lower per-minute inference cost for mass-market voice apps',
    ],
    sources: [
      {
        sourceName: 'AI4Bharat Research Publications',
        sourceType: 'research',
        url: 'https://ai4bharat.iitm.ac.in',
        publishedAt: '2026-12-08T10:00:00Z',
        claimSummary: 'Open Indic datasets and speech recognition benchmarks.',
      },
      {
        sourceName: 'Bhashini Digital India Portal',
        sourceType: 'official',
        url: 'https://bhashini.gov.in',
        publishedAt: '2026-12-08T11:00:00Z',
        claimSummary: 'National public infrastructure for Indian language translation and speech APIs.',
      },
    ],
    originalUrl: 'https://ai4bharat.iitm.ac.in',
    explanationsByLevel: {
      simple: {
        summary:
          'Indian tech teams are building fast voice AI that understands mixed regional languages like Hinglish so anyone can use apps by speaking naturally.',
        whatHappened:
          'New speech models and open datasets from Indian startups and IIT research groups make regional-language voice apps much faster and cheaper.',
        technicalExplanation:
          'Standard AI splits Indian words into too many tiny pieces, making it slow. Custom Indian-language tokenizers fix that.',
        howItWorks:
          'The app listens to spoken audio, turns it into structured actions, and replies clearly in the same dialect.',
        whatToLearn:
          'Learn how speech-to-text works and why tokenization efficiency directly affects AI speed and cost.',
      },
      technical: {
        summary:
          'Custom Indic tokenizers and quantized ASR/TTS pipelines cut latency and token fertility for code-mixed Indian languages across DPI apps.',
        whatHappened:
          'Open datasets and compact speech models enable real-time voice agents over constrained mobile bandwidth.',
        technicalExplanation:
          'Reduced token-per-word fertility lowers decode steps; streaming Conformer encoders process audio chunks in <200ms.',
        howItWorks:
          'Audio frames pass through quantized acoustic encoders -> language adapters -> deterministic API tool calls.',
        whatToLearn:
          'Study Conformer architectures, Word Error Rate (WER), and streaming WebSocket audio buffering.',
      },
      advanced: {
        summary:
          'Phonetic-aware BPE vocabularies paired with distilled streaming acoustic codecs achieve low-latency Indic voice orchestration under tight unit economics.',
        whatHappened:
          'Engineering focus shifts from large dense models to domain-adapted 2B–9B models with quantized KV caches.',
        technicalExplanation:
          'Addressing script diversity across Devanagari, Dravidian, and Latin transliterations requires balanced corpus sampling and CTC/Transducer joint decoding.',
        howItWorks:
          'End-to-end speech-to-speech pipelines bypass intermediate text roundtrips for prosody preservation where latency budgets are <300ms.',
        whatToLearn:
          'Analyze tokenizer fertility ratios across Unicode blocks and quantized neural audio codecs.',
      },
    },
  },
  {
    id: 'story-supply-chain-cve',
    headline: 'Critical CI/CD Dependency Pinning Advisory Highlights Artifact Attestation Gaps',
    category: 'Cybersecurity',
    topicGroup: 'Security',
    cardType: 'cybersecurity',
    importanceLevel: 'high',
    isBreaking: true,
    isTrending: false,
    dataOrigin: 'curated_reference',
    publisher: 'OpenSSF Security Advisory',
    publishedAt: '2026-12-09T06:00:00Z',
    readingTimeMinutes: 3,
    corroboratingSourcesCount: 3,
    evidenceStatus: 'Primary Source Confirmed',
    thumbnailUrl: IMAGE_ASSETS.cloudInfra,
    shortSummary:
      'Security maintainers urged engineering teams to pin third-party CI workflow actions by immutable commit SHA rather than mutable version tags after recent credential-exfiltration incidents.',
    whyItMatters:
      'A compromised upstream workflow tag can silently harvest cloud deployment tokens and npm/PyPI publishing secrets during automated builds.',
    whatHappened:
      'OpenSSF and GitHub security advisories reiterated mandatory SHA pinning, short-lived OIDC federation tokens, and SLSA build provenance checks.',
    technicalExplanation:
      'Mutable Git tags (`@v4`) can be force-pushed to point at a malicious commit. Pinning to a full 40-character commit SHA guarantees exact code immutability.',
    howItWorks:
      'Replace `@v4` references in CI YAML with `@<40-char-sha>` and pair CI deployments with OIDC short-lived cloud roles instead of static repository secrets.',
    industryImpact:
      'Prompts automated dependency bots (Dependabot/Renovate) across enterprises to enforce SHA-pinned workflow policies.',
    whatToLearn:
      'Practice SHA pinning in GitHub Actions, OIDC workload identity federation, and reading SLSA provenance attestations.',
    practicalApplications: [
      'Auditing `.github/workflows/*.yml` for unpinned third-party actions',
      'Replacing static AWS/GCP secret keys in CI with short-lived OIDC tokens',
    ],
    limitations: [
      'SHA pinning requires automated tooling (like Renovate or Dependabot) so security patches are still rolled forward regularly',
    ],
    relatedIds: ['story-ebpf-observability'],
    entities: {
      companies: ['OpenSSF', 'GitHub'],
      technologies: ['GitHub Actions', 'OIDC', 'SLSA Provenance', 'Sigstore'],
      models: [],
      researchTopics: ['Software Supply Chain Security'],
    },
    claims: [
      'Mutable Git tags allow upstream tag re-pointing if maintainer accounts are compromised',
      'OIDC federation eliminates long-lived cloud secrets stored in CI settings',
    ],
    sources: [
      {
        sourceName: 'OpenSSF Best Practices Guide',
        sourceType: 'official',
        url: 'https://openssf.org',
        publishedAt: '2026-12-09T05:30:00Z',
        claimSummary: 'Guidance on immutable action pinning and build provenance.',
      },
      {
        sourceName: 'GitHub Security Hardening Docs',
        sourceType: 'documentation',
        url: 'https://docs.github.com/en/actions/security-for-github-actions',
        publishedAt: '2026-12-09T06:00:00Z',
        claimSummary: 'Official documentation recommending full-length commit SHA pinning.',
      },
    ],
    originalUrl: 'https://openssf.org',
    explanationsByLevel: {
      simple: {
        summary:
          'When automated build tools download helper scripts by version nickname (like v4), an attacker who hijacks that nickname can steal passwords. Pinning exact IDs stops this.',
        whatHappened:
          'Security groups warned developers to lock their automated build pipelines to exact code snapshots.',
        technicalExplanation:
          'A version label like `v4` can be changed later, whereas a commit hash (SHA) permanently locks one exact version of the code.',
        howItWorks:
          'Developers update their build config files to reference the exact commit hash and use temporary login tokens that expire in minutes.',
        whatToLearn:
          'Learn how CI/CD pipelines work and why short-lived tokens are safer than stored passwords.',
      },
      technical: {
        summary:
          'Pinning CI/CD actions to full 40-char commit SHAs and adopting OIDC workload identity prevents upstream tag-hijack secret exfiltration.',
        whatHappened:
          'OpenSSF issued renewed supply-chain hardening guidance for build pipelines.',
        technicalExplanation:
          'Git tags are mutable pointers; full SHA pinning guarantees deterministic execution of reviewed code, while OIDC removes static secrets.',
        howItWorks:
          'Enable `persist-credentials: false`, pin actions by SHA, and verify artifact signatures with `gh attestation verify`.',
        whatToLearn:
          'Audit your CI workflows for `uses: org/repo@vX` and enable OIDC trust policies.',
      },
      advanced: {
        summary:
          'Defense-in-depth CI security combines immutable commit-SHA pinning, ephemeral OIDC claims scoped by branch/environment, and SLSA v1.0 provenance verification.',
        whatHappened:
          'Recent supply-chain postmortems revealed blind spots in runner memory inspection and mutable tag resolution.',
        technicalExplanation:
          'Egress-filtering runners plus strict `id-token: write` scope constraints limit blast radius even if a build dependency executes arbitrary code.',
        howItWorks:
          'Combine `step-security/harden-runner` network egress allowlists with cryptographic provenance verification prior to registry promotion.',
        whatToLearn:
          'Study SLSA Build Levels 2–3, Sigstore Cosign verification, and OIDC subject claim hardening.',
      },
    },
  },
  {
    id: 'story-oss-local-duckdb',
    headline: 'Open-Source Embedded Analytics Engines Reshape Small-to-Medium Data Pipelines',
    category: 'Open Source',
    topicGroup: 'Data',
    cardType: 'open_source',
    importanceLevel: 'standard',
    isBreaking: false,
    isTrending: true,
    dataOrigin: 'curated_reference',
    publisher: 'DuckDB & Apache Iceberg Community',
    publishedAt: '2026-12-07T16:00:00Z',
    readingTimeMinutes: 4,
    corroboratingSourcesCount: 2,
    evidenceStatus: 'Primary Source Confirmed',
    thumbnailUrl: IMAGE_ASSETS.devTools,
    shortSummary:
      'Single-node columnar engines like DuckDB paired with Apache Iceberg open table formats let teams query tens of gigabytes of Parquet directly from object storage without provisioning a Spark cluster.',
    whyItMatters:
      'Many data engineering workloads sit under 1 TB—running them on an in-process vectorized engine saves thousands in idle cluster costs and speeds up local iteration.',
    whatHappened:
      'Recent open-source releases strengthened native Iceberg catalog write support and parallel Parquet pushdown directly from S3-compatible object storage.',
    technicalExplanation:
      'Vectorized execution processes columnar batches inside CPU L1/L2 caches, avoiding JVM serialization and network shuffle overhead for single-machine workloads.',
    howItWorks:
      'The engine reads Parquet metadata footers over HTTP range requests, prunes irrelevant row groups via min/max statistics, and executes vectorized SQL.',
    industryImpact:
      'Data engineers increasingly adopt "small data" single-node tools before reaching for distributed clusters.',
    whatToLearn:
      'Learn columnar storage (Parquet), predicate pushdown, and open lakehouse table formats like Apache Iceberg.',
    practicalApplications: [
      'Running fast exploratory analytics over S3 Parquet logs from a laptop or single server',
      'Simplifying nightly ETL transforms in Python/GitHub Actions without dedicated warehouse compute',
    ],
    limitations: [
      'Not designed for multi-petabyte distributed joins or high-concurrency OLTP transactional writes',
    ],
    relatedIds: ['story-career-ai-systems'],
    entities: {
      companies: ['DuckDB Foundation', 'Apache Software Foundation'],
      technologies: ['DuckDB', 'Apache Iceberg', 'Apache Parquet', 'Arrow'],
      models: [],
      researchTopics: ['Vectorized Query Execution', 'Lakehouse Architecture'],
    },
    claims: [
      'Vectorized single-node engines handle gigabyte-to-terabyte Parquet datasets without distributed clusters',
      'HTTP range requests allow pruning irrelevant row groups prior to download',
    ],
    sources: [
      {
        sourceName: 'DuckDB Official Documentation',
        sourceType: 'documentation',
        url: 'https://duckdb.org/docs/',
        publishedAt: '2026-12-07T15:30:00Z',
        claimSummary: 'Architecture of vectorized execution and Parquet/Iceberg extensions.',
      },
      {
        sourceName: 'Apache Iceberg Specification',
        sourceType: 'official',
        url: 'https://iceberg.apache.org/spec/',
        publishedAt: '2026-12-07T16:00:00Z',
        claimSummary: 'Open table format specification enabling multi-engine interoperability.',
      },
    ],
    originalUrl: 'https://duckdb.org/docs/',
    explanationsByLevel: {
      simple: {
        summary:
          'Companies used to rent giant clusters of cloud computers just to analyze medium-sized spreadsheets and logs. New open-source tools do it fast on a single machine.',
        whatHappened:
          'Tools like DuckDB now work even better with open cloud file formats like Apache Iceberg.',
        technicalExplanation:
          'Instead of reading row by row, the database reads entire columns at once and skips files it does not need.',
        howItWorks:
          'It peeks at small summaries inside cloud files, downloads only the matching chunks, and computes totals locally.',
        whatToLearn:
          'Learn SQL fundamentals and why column-oriented files (Parquet) are much faster for analytics than CSV.',
      },
      technical: {
        summary:
          'In-process vectorized SQL over Parquet and Iceberg removes distributed cluster tax for datasets that fit on modern high-RAM/NVMe single nodes.',
        whatHappened:
          'Improved Iceberg catalog integration and S3 predicate pushdown broaden single-node lakehouse workflows.',
        technicalExplanation:
          'Columnar compression and SIMD vectorized operators maximize cache locality while HTTP range reads minimize object storage egress.',
        howItWorks:
          'Query planner pushes filters into Parquet row-group statistics before streaming compressed column chunks.',
        whatToLearn:
          'Practice writing analytical SQL (window functions, CTEs) and inspecting Parquet query plans.',
      },
      advanced: {
        summary:
          'SIMD-accelerated morsel-driven parallelism combined with open Iceberg metadata trees decouples compute sizing from storage layout.',
        whatHappened:
          'Right-sizing compute to single-node scale reduces tail latency and operational complexity across 80% of analytical DAGs.',
        technicalExplanation:
          'Out-of-core hash aggregation and spill-to-disk operators allow processing datasets larger than physical RAM.',
        howItWorks:
          'Morsel-driven task scheduling balances work across NUMA cores while zero-copy Arrow buffers bridge Python/Rust UDFs.',
        whatToLearn:
          'Study morsel-driven parallelism, Apache Arrow IPC zero-copy memory, and Iceberg snapshot isolation.',
      },
    },
  },
  {
    id: 'story-semiconductor-hbm',
    headline: 'High-Bandwidth Memory Packaging & Thermal Design Become Primary Bottlenecks for Next-Gen AI Chips',
    category: 'Semiconductors',
    topicGroup: 'Research',
    cardType: 'industry_update',
    importanceLevel: 'standard',
    isBreaking: false,
    isTrending: false,
    dataOrigin: 'curated_reference',
    publisher: 'Semiconductor Engineering Digest',
    publishedAt: '2026-12-06T12:00:00Z',
    readingTimeMinutes: 4,
    corroboratingSourcesCount: 2,
    evidenceStatus: 'Independently Corroborated',
    thumbnailUrl: IMAGE_ASSETS.roboticsHw,
    shortSummary:
      'Advanced 2.5D/3D packaging capacity and liquid-cooling thermal envelopes—not transistor gate density alone—now dictate how fast next-generation AI accelerators scale.',
    whyItMatters:
      'Understanding hardware bottlenecks explains why inference pricing, cloud GPU availability, and edge-AI quantization matter so much to software architects.',
    whatHappened:
      'Foundries and memory suppliers expanded CoWoS/hybrid-bonding lines while hyperscalers standardized direct-to-chip liquid cooling racks.',
    technicalExplanation:
      'HBM stacks sit directly adjacent to logic dies on silicon interposers via thousands of micro-bumps to deliver terabytes-per-second memory bandwidth.',
    howItWorks:
      'Vertical TSVs (Through-Silicon Vias) connect stacked DRAM dies; silicon interposers route wide, short buses to tensor cores to minimize energy per bit moved.',
    industryImpact:
      'Shapes cloud instance pricing and drives software demand for lower-precision FP8/INT4 inference.',
    whatToLearn:
      'Understand why moving data from memory to compute costs more energy and time than arithmetic itself.',
    practicalApplications: [
      'Sizing GPU instances accurately for memory-bound LLM inference vs compute-bound training',
    ],
    limitations: [
      'Advanced packaging yields and rack power delivery limits constrain global cluster expansion timelines',
    ],
    relatedIds: ['story-kv-cache-arxiv'],
    entities: {
      companies: ['TSMC', 'SK Hynix', 'NVIDIA', 'AMD'],
      technologies: ['HBM3E/HBM4', 'CoWoS Packaging', 'Through-Silicon Vias', 'Liquid Cooling'],
      models: [],
      researchTopics: ['Advanced Packaging', 'Memory Wall'],
    },
    claims: [
      'Advanced packaging capacity limits accelerator supply independently of wafer lithography',
      'Data movement dominates accelerator energy budgets',
    ],
    sources: [
      {
        sourceName: 'IEEE Spectrum Semiconductors',
        sourceType: 'independent',
        url: 'https://spectrum.ieee.org/topic/semiconductors/',
        publishedAt: '2026-12-06T11:30:00Z',
        claimSummary: 'Analysis of HBM packaging and thermal constraints in AI data centers.',
      },
      {
        sourceName: 'NVIDIA Technical Architecture Briefs',
        sourceType: 'official',
        url: 'https://developer.nvidia.com',
        publishedAt: '2026-12-06T12:00:00Z',
        claimSummary: 'Details on memory bandwidth and tensor core scaling.',
      },
    ],
    originalUrl: 'https://spectrum.ieee.org/topic/semiconductors/',
    explanationsByLevel: {
      simple: {
        summary:
          'Making AI chips faster is no longer just about shrinking transistors—it is about stacking super-fast memory right next to the chip and keeping it cool.',
        whatHappened:
          'Chipmakers are focusing heavily on advanced chip packaging and liquid cooling.',
        technicalExplanation:
          'AI models spend most of their time fetching numbers from memory, so memory wires have to be very short and very wide.',
        howItWorks:
          'Memory chips are stacked vertically like skyscrapers right beside the processor on a special silicon base.',
        whatToLearn:
          'Learn the basics of CPU/GPU cache, RAM bandwidth, and why smaller quantized AI models run faster.',
      },
      technical: {
        summary:
          '2.5D silicon interposers and stacked HBM address the memory wall, shifting datacenter bottlenecks to packaging yield and thermal dissipation.',
        whatHappened:
          'Packaging expansion and liquid cooling adoption lead hardware roadmaps.',
        technicalExplanation:
          'TSVs stack DRAM dies vertically while wide interposer buses cut pJ/bit transfer energy compared to off-package GDDR.',
        howItWorks:
          'High-density micro-bumps link HBM stacks directly to compute chiplets.',
        whatToLearn:
          'Understand roofline models (FLOPs/s vs GB/s) to diagnose whether your workload is compute- or memory-bound.',
      },
      advanced: {
        summary:
          'Hybrid Cu-Cu bonding and co-packaged optics represent the next inflection beyond organic/silicon interposer reticle limits.',
        whatHappened:
          'Thermal density >1000W per socket forces rack-level cold-plate cooling standardization.',
        technicalExplanation:
          'Signal integrity at multi-terabit inter-chiplet links demands shorter trace lengths and silicon photonics for scale-up fabrics.',
        howItWorks:
          'Co-design between FP4/FP8 quantization formats and SRAM/HBM hierarchy keeps tensor pipelines fed.',
        whatToLearn:
          'Study roofline analysis, reticle-size limits, and chiplet interconnect standards (UCIe).',
      },
    },
  },
  {
    id: 'story-career-ai-systems',
    headline: 'What Engineering Hiring Teams Actually Look For in 2026: Systems Fundamentals + Evaluation Rigor',
    category: 'Career and Internships',
    topicGroup: 'Careers',
    cardType: 'career_skill',
    importanceLevel: 'standard',
    isBreaking: false,
    isTrending: true,
    dataOrigin: 'curated_reference',
    publisher: 'TechPulse Career Intelligence',
    publishedAt: '2026-12-08T08:30:00Z',
    readingTimeMinutes: 5,
    corroboratingSourcesCount: 2,
    evidenceStatus: 'Independently Corroborated',
    thumbnailUrl: IMAGE_ASSETS.devTools,
    shortSummary:
      'As AI code assistants handle boilerplate syntax, engineering interviews for freshers and mid-level developers increasingly test debugging, API contract design, SQL modeling, and LLM output evaluation.',
    whyItMatters:
      'Students and developers who pair strong computer science fundamentals with measurable evaluation and observability skills stand out from prompt-only portfolio projects.',
    whatHappened:
      'Technical hiring retrospectives across startups and cloud firms highlight a shift away from toy wrapper demos toward reliability, testing, and clear architectural reasoning.',
    technicalExplanation:
      'Production software requires deterministic tests, error handling, latency budgets, and eval suites—areas where unreviewed generated code frequently fails.',
    howItWorks:
      'Build projects with real automated tests, clear failure modes, database constraints, and documented tradeoffs rather than UI-only prototypes.',
    industryImpact:
      'Guides university students and career-switchers toward durable engineering skills.',
    whatToLearn:
      'Master HTTP/REST fundamentals, TypeScript/Python testing, database indexing, and writing reproducible evaluation benchmarks for AI features.',
    practicalApplications: [
      'Adding a deterministic evaluation test suite to any AI-powered portfolio project',
      'Writing clear architecture decision records (ADRs) explaining why you chose a database or queue',
    ],
    limitations: [
      'Hiring practices vary widely by company size and region; foundational data structures remain common in campus placements',
    ],
    relatedIds: ['story-mcp-agent-interop', 'story-oss-local-duckdb'],
    entities: {
      companies: ['Engineering Hiring Teams'],
      technologies: ['Automated Testing', 'SQL', 'Distributed Systems', 'LLM Evals'],
      models: [],
      researchTopics: ['Software Engineering Skills'],
    },
    claims: [
      'Debugging and verification skills grow more valuable as code generation accelerates',
      'Evaluated, well-tested projects differentiate candidates over thin API wrappers',
    ],
    sources: [
      {
        sourceName: 'Pragmatic Engineering Hiring Discussions',
        sourceType: 'independent',
        url: 'https://newsletter.pragmaticengineer.com',
        publishedAt: '2026-12-08T08:00:00Z',
        claimSummary: 'Observations on shifting technical interview expectations.',
      },
      {
        sourceName: 'ACM Queue Systems Perspectives',
        sourceType: 'research',
        url: 'https://queue.acm.org',
        publishedAt: '2026-12-08T08:30:00Z',
        claimSummary: 'Analysis of verification and systems thinking in modern software.',
      },
    ],
    originalUrl: 'https://queue.acm.org',
    explanationsByLevel: {
      simple: {
        summary:
          'Because AI can write basic code quickly, companies now value developers who can test code, find bugs, design clean systems, and explain how things work.',
        whatHappened:
          'Hiring managers say freshers who understand debugging, databases, and testing stand out much more than those who only build quick AI chat clones.',
        technicalExplanation:
          'Real software needs clear error handling, fast database queries, and automated checks so bugs do not reach users.',
        howItWorks:
          'When building a portfolio project, include unit tests, explain your architecture choices, and handle edge cases cleanly.',
        whatToLearn:
          'Focus on Git, SQL, writing unit tests, reading logs, and debugging network errors.',
      },
      technical: {
        summary:
          'Hiring benchmarks prioritize verification, API design, database modeling, and structured evaluation harnesses over raw syntax recall.',
        whatHappened:
          'Engineering loops increasingly feature code-review, debugging broken services, and system tradeoffs.',
        technicalExplanation:
          'Candidates who treat AI outputs as untrusted drafts—verifying types, security boundaries, and latency—deliver higher production reliability.',
        howItWorks:
          'Demonstrate competence by shipping reproducible repos with CI tests, schema migrations, and clear README architecture notes.',
        whatToLearn:
          'Practice reading unfamiliar codebases, writing integration tests, and building deterministic LLM eval datasets.',
      },
      advanced: {
        summary:
          'Technical differentiation shifts up the abstraction stack toward invariant specification, observability-driven debugging, and cost/latency modeling.',
        whatHappened:
          'Senior and entry-level rubrics alike emphasize system boundaries, failure recovery, and empirical benchmarking.',
        technicalExplanation:
          'Evaluating probabilistic components inside deterministic systems requires golden datasets, regression gates, and strict schema contracts.',
        howItWorks:
          'Structure projects around formal contracts, measurable SLIs, and automated chaos/edge-case verification.',
        whatToLearn:
          'Study contract testing, database query plans (`EXPLAIN ANALYZE`), and statistical evaluation of non-deterministic outputs.',
      },
    },
  },
];

export const CURATED_TOOLS: TechTool[] = [
  {
    id: 'tool-duckdb',
    name: 'DuckDB',
    tagline: 'In-process analytical SQL database for fast local & cloud-storage queries',
    description:
      'An embedded, vectorized columnar SQL OLAP database that runs directly inside Python, Node.js, or CLI without a separate database server.',
    problemSolved:
      'Eliminates spinning up heavy distributed Spark/warehouse clusters for gigabyte-scale CSV, Parquet, JSON, and Iceberg analytics.',
    category: 'Data engineering',
    features: [
      'Vectorized columnar execution engine',
      'Direct Parquet, CSV, JSON, and S3 querying',
      'Zero external server dependencies',
      'Native Python Pandas/Polars & Apache Arrow integration',
    ],
    pricingStatus: 'Open Source',
    pricingNote: 'MIT-licensed open-source core; MotherDuck offers separate managed cloud hosting.',
    pricingSourceUrl: 'https://duckdb.org/docs/license',
    pricingVerifiedAt: '2026-12-09',
    officialUrl: 'https://duckdb.org',
    docsUrl: 'https://duckdb.org/docs/',
    githubUrl: 'https://github.com/duckdb/duckdb',
    beginnerDifficulty: 'Beginner Friendly',
    alternatives: ['SQLite (OLTP focus)', 'Polars', 'ClickHouse Local'],
    dataOrigin: 'curated_reference',
  },
  {
    id: 'tool-ruff',
    name: 'Ruff',
    tagline: 'High-speed Python linter and code formatter written in Rust',
    description:
      'Replaces Flake8, Black, isort, and dozens of Python lint plugins with a single Rust-powered binary.',
    problemSolved:
      'Cuts CI Python linting and formatting wait times from tens of seconds down to milliseconds.',
    category: 'Developer tools',
    features: [
      '800+ built-in lint rules',
      'Drop-in Black-compatible formatting',
      'Native pyproject.toml configuration',
      'IDE LSP integration',
    ],
    pricingStatus: 'Open Source',
    pricingNote: 'MIT-licensed open-source tool maintained by Astral.',
    pricingSourceUrl: 'https://docs.astral.sh/ruff/',
    pricingVerifiedAt: '2026-12-09',
    officialUrl: 'https://docs.astral.sh/ruff/',
    docsUrl: 'https://docs.astral.sh/ruff/',
    githubUrl: 'https://github.com/astral-sh/ruff',
    beginnerDifficulty: 'Beginner Friendly',
    alternatives: ['Flake8 + Black', 'Pylint'],
    dataOrigin: 'curated_reference',
  },
  {
    id: 'tool-ollama',
    name: 'Ollama',
    tagline: 'Local open-weight LLM runtime with clean REST API and model registry',
    description:
      'Packages quantized open-weight language and embedding models into a single local runtime for macOS, Linux, and Windows.',
    problemSolved:
      'Simplifies running Llama, Qwen, Gemma, and Mistral models locally without manual GGUF/CUDA setup.',
    category: 'AI tools',
    features: [
      'One-command local model execution',
      'OpenAI-compatible local HTTP endpoints',
      'Structured JSON output & tool calling support',
      'Local embedding generation for private RAG',
    ],
    pricingStatus: 'Free',
    pricingNote: 'Open-source MIT runtime (free locally; hardware compute costs apply).',
    pricingSourceUrl: 'https://github.com/ollama/ollama/blob/main/LICENSE',
    pricingVerifiedAt: '2026-12-09',
    officialUrl: 'https://ollama.com',
    docsUrl: 'https://github.com/ollama/ollama/tree/main/docs',
    githubUrl: 'https://github.com/ollama/ollama',
    beginnerDifficulty: 'Beginner Friendly',
    alternatives: ['llama.cpp', 'vLLM', 'LM Studio'],
    dataOrigin: 'curated_reference',
  },
  {
    id: 'tool-opentelemetry',
    name: 'OpenTelemetry',
    tagline: 'Vendor-neutral standard and SDKs for traces, metrics, and logs',
    description:
      'CNCF standard providing language SDKs and collectors to instrument distributed applications without vendor lock-in.',
    problemSolved:
      'Prevents teams from rewriting telemetry instrumentation every time they change monitoring vendors.',
    category: 'Cloud',
    features: [
      'Unified traces, metrics, and logs signals',
      'Collector pipeline for filtering and batching',
      'Auto-instrumentation for Node, Python, Go, Java',
      'OTLP wire protocol',
    ],
    pricingStatus: 'Open Source',
    pricingNote: 'Apache 2.0 open-source CNCF project; backend storage platforms charge separately.',
    pricingSourceUrl: 'https://opentelemetry.io',
    pricingVerifiedAt: '2026-12-09',
    officialUrl: 'https://opentelemetry.io',
    docsUrl: 'https://opentelemetry.io/docs/',
    githubUrl: 'https://github.com/open-telemetry',
    beginnerDifficulty: 'Intermediate',
    alternatives: ['Prometheus + Jaeger', 'Vendor proprietary agents'],
    dataOrigin: 'curated_reference',
  },
  {
    id: 'tool-trivy',
    name: 'Trivy',
    tagline: 'Comprehensive container, filesystem, IaC, and SBOM security scanner',
    description:
      'Scans container images, OS packages, language lockfiles, Terraform configs, and Kubernetes manifests for known CVEs and misconfigurations.',
    problemSolved:
      'Catches vulnerable dependencies and insecure cloud defaults directly in developer workflows and CI.',
    category: 'Security',
    features: [
      'CVE detection across OS and app lockfiles',
      'Terraform & Kubernetes misconfiguration checks',
      'CycloneDX / SPDX SBOM generation',
      'Secret scanning in repositories',
    ],
    pricingStatus: 'Open Source',
    pricingNote: 'Apache 2.0 open-source CLI scanner by Aqua Security.',
    pricingSourceUrl: 'https://trivy.dev',
    pricingVerifiedAt: '2026-12-09',
    officialUrl: 'https://trivy.dev',
    docsUrl: 'https://aquasecurity.github.io/trivy/',
    githubUrl: 'https://github.com/aquasecurity/trivy',
    beginnerDifficulty: 'Beginner Friendly',
    alternatives: ['Grype', 'Snyk CLI'],
    dataOrigin: 'curated_reference',
  },
  {
    id: 'tool-linear',
    name: 'Linear',
    tagline: 'Keyboard-first issue tracking and engineering roadmap platform',
    description:
      'Fast project planning and issue tracking system built around cycles, triage queues, and GitHub/GitLab pull-request sync.',
    problemSolved:
      'Replaces sluggish legacy ticketing systems with responsive workflows built for software engineering teams.',
    category: 'Productivity',
    features: [
      'Sub-50ms local-first sync engine',
      'Automated PR status transitions',
      'Engineering cycles and roadmap views',
      'GraphQL API & webhooks',
    ],
    pricingStatus: 'Freemium',
    pricingNote: 'Free plan for small teams (issue cap applies); paid per-seat plans for larger orgs.',
    pricingSourceUrl: 'https://linear.app/pricing',
    pricingVerifiedAt: '2026-12-09',
    officialUrl: 'https://linear.app',
    docsUrl: 'https://linear.app/docs',
    beginnerDifficulty: 'Beginner Friendly',
    alternatives: ['GitHub Issues', 'Jira', 'Plane (Open Source)'],
    dataOrigin: 'curated_reference',
  },
];

export const CURATED_TRENDING: TrendingItem[] = [
  {
    id: 'trend-mcp-spec',
    name: 'Model Context Protocol (MCP) Ecosystem',
    section: 'Technology announcements',
    category: 'AI Agents',
    whyTrending: 'Widespread adoption across AI IDEs, agent frameworks, and enterprise tool connectors.',
    sourceName: 'Model Context Protocol',
    officialUrl: 'https://modelcontextprotocol.io',
    popularitySignal: 'High developer adoption across major AI coding tools',
    growthSignal: 'Rapid multi-language SDK expansion (TS, Python, Go, Java)',
    editorialImportance: 'High',
    verifiedMetricNote: 'Verified official specification & public GitHub SDK repositories (live star counts omitted unless fetched via GitHub API).',
    dataOrigin: 'curated_reference',
  },
  {
    id: 'trend-small-reasoning',
    name: 'Compact Reasoning & Edge-Quantized LLMs',
    section: 'Trending AI models',
    category: 'Artificial Intelligence',
    whyTrending: 'Test-time compute and distillation allow 4B–14B models to solve coding and math tasks locally.',
    sourceName: 'Hugging Face & arXiv Research',
    officialUrl: 'https://arxiv.org/list/cs.AI/recent',
    popularitySignal: 'Top-discussed category in local AI and mobile inference communities',
    growthSignal: 'Accelerating 4-bit quantization ecosystem adoption',
    editorialImportance: 'High',
    dataOrigin: 'curated_reference',
  },
  {
    id: 'trend-uv-python',
    name: 'uv (Astral Python Package & Project Manager)',
    section: 'Popular developer tools',
    category: 'Programming Languages',
    whyTrending: 'Unifies pip, virtualenv, pyenv, and pipx in a single Rust binary with lockfile reproducibility.',
    sourceName: 'Astral Documentation',
    officialUrl: 'https://docs.astral.sh/uv/',
    popularitySignal: 'Widely recommended across Python web & ML repositories',
    growthSignal: 'Fast migration in CI pipelines for faster container builds',
    editorialImportance: 'High',
    dataOrigin: 'curated_reference',
  },
  {
    id: 'trend-vllm-repo',
    name: 'vLLM (High-Throughput LLM Serving Engine)',
    section: 'Fast-growing GitHub repositories',
    category: 'Open Source',
    whyTrending: 'PagedAttention and continuous batching make it a standard open-source serving engine for production LLMs.',
    sourceName: 'GitHub vLLM Project',
    officialUrl: 'https://github.com/vllm-project/vllm',
    popularitySignal: 'Core infrastructure for self-hosted inference',
    growthSignal: 'Active contributor velocity across multi-modal & speculative decoding',
    editorialImportance: 'High',
    dataOrigin: 'curated_reference',
  },
  {
    id: 'trend-kv-eviction',
    name: 'Attention-Sink KV Cache Compression Research',
    section: 'Research developments',
    category: 'Research and Innovation',
    whyTrending: 'Directly lowers VRAM costs for 100k+ token agent sessions without retraining.',
    sourceName: 'arXiv cs.LG',
    officialUrl: 'https://arxiv.org/list/cs.LG/recent',
    popularitySignal: 'Strong citation momentum in efficient-ML workshops',
    growthSignal: 'Emerging kernel integrations in inference runtimes',
    editorialImportance: 'High',
    dataOrigin: 'curated_reference',
  },
  {
    id: 'trend-ai-evals-discussion',
    name: 'Deterministic Evals Over "Vibe Checks" in Agent Engineering',
    section: 'Emerging industry discussions',
    category: 'Software Development',
    whyTrending: 'Teams scaling AI features in production hit silent regressions without automated rubric & unit evals.',
    sourceName: 'Engineering Blogs & Hacker News',
    officialUrl: 'https://news.ycombinator.com',
    popularitySignal: 'Frequent subject in engineering postmortems',
    growthSignal: 'Growing adoption of CI regression gates for prompts & tools',
    editorialImportance: 'High',
    dataOrigin: 'curated_reference',
  },
];

export const LEARNING_MODULES: LearningModule[] = [
  {
    id: 'module-how-ai-agents-work',
    title: 'How AI Agents Work',
    subtitle: 'From single-turn chat completions to reliable, tool-using perception-action loops',
    category: 'AI Agents',
    difficulty: 'Intermediate',
    estimatedMinutes: 25,
    introduction:
      'A standard language model generates text in one forward pass from prompt to reply. An AI agent wraps that reasoning model inside a control loop equipped with memory, structured tools, and verification steps so it can plan, act on external systems, inspect results, and recover from errors.',
    beginnerExplanation:
      'Imagine the difference between asking a friend for cooking advice over text versus hiring a chef who can check the fridge, look up a recipe, taste the soup, and adjust seasoning before serving. An AI agent is a model given hands (tools) and a checklist loop so it can inspect real information and complete multi-step tasks safely.',
    technicalExplanation:
      'An agent architecture orchestrates a state machine around an LLM policy. On each iteration, the orchestrator constructs a context window containing system constraints, conversation/working memory, and typed tool declarations (FunctionDeclaration / JSON Schema). When the model emits a tool call instead of a final message, the runtime executes the deterministic function, appends the toolResponse observation to state, and re-invokes the model until a termination condition or step budget is reached.',
    architectureNodes: [
      {
        id: 'node-goal',
        label: '1. User Goal & Guardrails',
        role: 'Input & Policy Boundary',
        detail: 'Receives the user task alongside system instructions, permission scopes, and max-step/token budgets.',
      },
      {
        id: 'node-planner',
        label: '2. LLM Reasoning Core',
        role: 'Policy / Decision Engine',
        detail: 'Evaluates current state and decides whether to ask for clarification, invoke a tool, or emit the final verified answer.',
      },
      {
        id: 'node-memory',
        label: '3. Working & Long-Term Memory',
        role: 'Context Management',
        detail: 'Combines short-term scratchpad steps with retrieved vector/SQL facts while pruning stale context.',
      },
      {
        id: 'node-tools',
        label: '4. Tool Router & Sandbox',
        role: 'Action Execution',
        detail: 'Validates JSON Schema arguments, enforces human approval for destructive actions, and runs API/DB/code tools.',
      },
      {
        id: 'node-verifier',
        label: '5. Observation & Evaluator',
        role: 'Feedback Loop',
        detail: 'Captures tool outputs or errors, checks invariants (e.g., tests pass / schema valid), and feeds observations back to the planner.',
      },
    ],
    workflowSteps: [
      {
        step: 'Step 01',
        title: 'Goal Parsing & Context Assembly',
        detail: 'The runtime loads system policies, user preferences, and relevant tool schemas into the initial prompt state.',
      },
      {
        step: 'Step 02',
        title: 'Plan & Tool Selection',
        detail: 'The model reasons over the goal and emits a structured tool invocation (for example, searchDocs({ query: "KV cache" })).',
      },
      {
        step: 'Step 03',
        title: 'Schema Validation & Permission Gate',
        detail: 'Before executing, the host validates argument types and checks whether the action is read-only or requires user confirmation.',
      },
      {
        step: 'Step 04',
        title: 'Tool Execution & Observation',
        detail: 'The host runs the tool, handles timeouts/errors gracefully, and appends the structured observation back into message history.',
      },
      {
        step: 'Step 05',
        title: 'Verification & Final Synthesis',
        detail: 'Once sufficient evidence is gathered—or the step budget is hit—the agent synthesizes a grounded answer citing observed sources.',
      },
    ],
    realWorldApplications: [
      'Automated software debugging agents that read stack traces, inspect files, run unit tests, and propose minimal patches',
      'Security triage agents that correlate CVE advisories against repository lockfiles (package-lock.json, Cargo.lock)',
      'Data analyst assistants that generate read-only SQL queries, inspect query errors, and visualize verified aggregates',
    ],
    toolsAndFrameworks: [
      { name: '@google/genai Function Calling', role: 'Native structured tool declarations & hybrid search grounding', url: 'https://ai.google.dev' },
      { name: 'Model Context Protocol (MCP)', role: 'Standardized client-server interface for exposing tools & resources', url: 'https://modelcontextprotocol.io' },
      { name: 'LangGraph', role: 'Explicit stateful graph workflows with checkpoints and human-in-the-loop interrupts', url: 'https://langchain-ai.github.io/langgraph/' },
    ],
    githubRepos: [
      { name: 'modelcontextprotocol/typescript-sdk', description: 'Official TypeScript SDK for building MCP tool servers and clients', url: 'https://github.com/modelcontextprotocol/typescript-sdk' },
      { name: 'googleapis/js-genai', description: 'Google GenAI TypeScript/JS SDK with function calling & structured schemas', url: 'https://github.com/googleapis/js-genai' },
    ],
    limitations: [
      'Compounding error rates: if each step has 95% reliability, a 20-step unverified loop drops below 36% end-to-end success',
      'Prompt injection risk when agents ingest untrusted web pages or external emails containing hidden instructions',
      'Latency and token cost multiply with every round-trip turn unless bounded by step caps and caching',
    ],
    futureDevelopments: [
      'Smaller specialized routing models handling fast tool dispatch while larger reasoning models verify high-stakes steps',
      'Formal sandboxed micro-VMs and capability-based OAuth tokens replacing broad static API keys',
    ],
    codeExample: {
      language: 'typescript',
      caption: 'Minimal bounded agent loop with schema validation and max-step guard',
      code: `async function runBoundedAgent(goal: string, maxSteps = 5) {
  const history = [{ role: 'user', text: goal }];

  for (let step = 1; step <= maxSteps; step++) {
    const decision = await callPlannerModel(history, TOOL_SCHEMAS);

    if (decision.type === 'final_answer') {
      return { status: 'completed', answer: decision.text, steps: step };
    }

    // Validate tool arguments before execution
    const parsedArgs = validateToolArgs(decision.toolName, decision.args);
    const observation = await executeReadOnlyTool(decision.toolName, parsedArgs);
    history.push({ role: 'tool', text: JSON.stringify(observation) });
  }

  return { status: 'budget_exhausted', answer: 'Stopped at max step limit.' };
}`,
    },
    quiz: [
      {
        id: 'q1',
        question: 'Why must production AI agents enforce a maximum step budget and schema validation?',
        options: [
          'To prevent infinite retry loops, runaway token costs, and malformed tool arguments',
          'Because language models cannot return JSON without at least 10 steps',
          'To bypass HTTPS TLS verification on external APIs',
        ],
        correctIndex: 0,
        explanation:
          'Bounding steps prevents infinite failure loops and runaway costs, while strict schema validation ensures deterministic tool inputs.',
      },
      {
        id: 'q2',
        question: 'What is the primary security risk when an agent reads untrusted external web pages?',
        options: [
          'CSS font rendering mismatches',
          'Indirect prompt injection instructing the agent to misuse its connected tools',
          'Automatic GPU clock throttling',
        ],
        correctIndex: 1,
        explanation:
          'Untrusted content can embed adversarial instructions attempting to hijack tool calls—requiring least-privilege scoping and user confirmation.',
      },
    ],
    references: [
      { label: 'Anthropic: Building Effective Agents', url: 'https://www.anthropic.com/engineering/building-effective-agents' },
      { label: 'Google AI Function Calling Guide', url: 'https://ai.google.dev/gemini-api/docs/function-calling' },
    ],
  },
  {
    id: 'module-ebpf-observability',
    title: 'eBPF & Cloud-Native Observability',
    subtitle: 'How Linux kernel probes trace microservices safely with near-zero instrumentation',
    category: 'Cloud Computing',
    difficulty: 'Advanced',
    estimatedMinutes: 20,
    introduction:
      'eBPF allows sandboxed bytecode programs to run safely inside the Linux kernel on network, syscall, and function events without writing custom kernel modules or crashing the OS.',
    beginnerExplanation:
      'Think of eBPF as installing tiny, safety-checked traffic cameras inside the operating system itself so you can measure every network request without editing every app.',
    technicalExplanation:
      'Before loading an eBPF program, the Linux kernel verifier statically proves termination, bounded loops, and safe memory access. Probes write telemetry into lockless ring buffers read by user-space OpenTelemetry collectors.',
    architectureNodes: [
      {
        id: 'ebpf-app',
        label: '1. Containerized Service',
        role: 'User Space Binary',
        detail: 'Runs unmodified Go, Node, Python, or Rust workloads issuing standard sockets and TLS calls.',
      },
      {
        id: 'ebpf-probe',
        label: '2. Kernel / Uprobe Hook',
        role: 'Verified eBPF Bytecode',
        detail: 'Attaches to tcp_sendmsg or SSL_write events and records nanosecond timestamps.',
      },
      {
        id: 'ebpf-map',
        label: '3. Ring Buffer & eBPF Maps',
        role: 'Zero-Copy Shared Memory',
        detail: 'Correlates request start/end by socket file descriptor and streams events efficiently to user space.',
      },
      {
        id: 'ebpf-otel',
        label: '4. Node OTel Collector',
        role: 'Aggregation & Export',
        detail: 'Enriches events with Kubernetes Pod labels and exports standard OTLP traces and histograms.',
      },
    ],
    workflowSteps: [
      {
        step: 'Step 01',
        title: 'Bytecode Verification',
        detail: 'The kernel verifier validates pointer bounds and ensures no infinite loops exist before attachment.',
      },
      {
        step: 'Step 02',
        title: 'Event Capture & Correlation',
        detail: 'Hooks capture socket timestamps and container cgroup IDs without blocking request execution.',
      },
      {
        step: 'Step 03',
        title: 'OTLP Export',
        detail: 'The node DaemonSet batches spans and ships them to Prometheus, Tempo, or Jaeger.',
      },
    ],
    realWorldApplications: [
      'Measuring p99 microservice latency across mixed-language Kubernetes clusters',
      'Detecting anomalous outbound network connections at the kernel level',
    ],
    toolsAndFrameworks: [
      { name: 'Cilium Hubble', role: 'eBPF-based Kubernetes networking and service-map observability', url: 'https://cilium.io' },
      { name: 'OpenTelemetry', role: 'Standardized OTLP trace and metric pipelines', url: 'https://opentelemetry.io' },
    ],
    githubRepos: [
      { name: 'cilium/cilium', description: 'eBPF-based networking, observability, and security', url: 'https://github.com/cilium/cilium' },
    ],
    limitations: [
      'Requires modern Linux kernels and elevated container privileges on the host node',
    ],
    futureDevelopments: [
      'Deeper continuous CPU profiling combined seamlessly with distributed trace spans',
    ],
    codeExample: {
      language: 'c',
      caption: 'Simplified eBPF kprobe timing hook concept',
      code: `SEC("kprobe/tcp_sendmsg")
int trace_tcp_send(struct pt_regs *ctx) {
  u64 pid_tgid = bpf_get_current_pid_tgid();
  u64 ts = bpf_ktime_get_ns();
  bpf_map_update_elem(&start_times, &pid_tgid, &ts, BPF_ANY);
  return 0;
}`,
    },
    quiz: [
      {
        id: 'ebpf-q1',
        question: 'What component prevents a buggy eBPF program from crashing the Linux kernel?',
        options: [
          'The Browser DOM Parser',
          'The in-kernel static eBPF Verifier',
          'The DNS Resolver',
        ],
        correctIndex: 1,
        explanation:
          'Every eBPF program must pass the kernel verifier, which statically checks memory bounds and termination guarantees.',
      },
    ],
    references: [
      { label: 'eBPF.io Official Documentation', url: 'https://ebpf.io/what-is-ebpf/' },
    ],
  },
];

export const BRIEFING_ARCHIVES: BriefingArchive[] = [
  {
    id: 'briefing-2026-12-09',
    dateLabel: 'Wednesday, Dec 9, 2026',
    title: 'Agent Interoperability, Inference Memory & CI Supply Chain',
    storyIds: [
      'story-mcp-agent-interop',
      'story-kv-cache-arxiv',
      'story-supply-chain-cve',
      'story-india-sovereign-ai',
      'story-career-ai-systems',
    ],
    completed: false,
  },
  {
    id: 'briefing-2026-12-08',
    dateLabel: 'Tuesday, Dec 8, 2026',
    title: 'Kernel Observability, Embedded Analytics & Hardware Bottlenecks',
    storyIds: [
      'story-ebpf-observability',
      'story-oss-local-duckdb',
      'story-semiconductor-hbm',
    ],
    completed: true,
  },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-daily-ready',
    title: 'Your Daily TechPulse Briefing is ready',
    body: '5 verified developments across AI Agents, Research, Cybersecurity, and Career skills.',
    category: 'Daily briefing ready',
    createdAt: '2026-12-09T07:00:00Z',
    read: false,
    targetScreen: 'briefing',
  },
  {
    id: 'notif-security-sha',
    title: 'Security Advisory: CI/CD Action Pinning',
    body: 'OpenSSF reiterated immutable commit-SHA pinning for automated workflows.',
    category: 'Important security updates',
    createdAt: '2026-12-09T06:15:00Z',
    read: false,
    targetScreen: 'detail',
    targetId: 'story-supply-chain-cve',
  },
  {
    id: 'notif-mcp-break',
    title: 'Major AI Announcement: Multi-Vendor Tool Protocol',
    body: 'Aligned JSON-RPC tool schemas ship across TypeScript and Python agent SDKs.',
    category: 'Major AI announcements',
    createdAt: '2026-12-09T14:40:00Z',
    read: false,
    targetScreen: 'detail',
    targetId: 'story-mcp-agent-interop',
  },
  {
    id: 'notif-research-kv',
    title: 'New Research: Sub-Linear KV Cache Eviction',
    body: 'New arXiv cs.LG paper shows 60% memory reduction on 128k-token decoding.',
    category: 'New research',
    createdAt: '2026-12-09T09:30:00Z',
    read: true,
    targetScreen: 'detail',
    targetId: 'story-kv-cache-arxiv',
  },
];
