/** Compact custom-RPC editor — saves to localStorage, reloads so rpc-boot remerges. */

const meta = () => window.__HEX_CALC_RPC_META__;
const KEY = () => meta()?.storageKey || "hex-calculator-rpc";

function loadLocal() {
  try {
    return JSON.parse(localStorage.getItem(KEY()) || "{}") || {};
  } catch {
    return {};
  }
}

function mount() {
  if (document.getElementById("rpc-panel")) return;
  const local = loadLocal();
  const panel = document.createElement("details");
  panel.id = "rpc-panel";
  panel.className = "rpc-panel";
  panel.innerHTML = `
    <summary>Custom RPC</summary>
    <div class="rpc-panel-body">
      <p>Optional. Custom URLs tried first; public failover stays. Browser save or <code>rpc.local.json</code> (not shipped). Shipped <code>rpc.json</code> stays empty.</p>
      <label>PulseChain RPC (one per line)
        <textarea id="rpc-pulse" rows="3" spellcheck="false" placeholder="https://your-node.example/ or http://lan-host:8545"></textarea>
      </label>
      <label>Ethereum RPC (one per line)
        <textarea id="rpc-eth" rows="3" spellcheck="false" placeholder="https://your-eth-node.example/"></textarea>
      </label>
      <div class="rpc-panel-actions">
        <button type="button" id="rpc-save">Save &amp; reload</button>
        <button type="button" id="rpc-clear">Clear browser RPCs</button>
      </div>
      <p class="rpc-panel-active" id="rpc-active"></p>
    </div>
  `;
  document.body.appendChild(panel);

  const style = document.createElement("style");
  style.textContent = `
    .rpc-panel{position:fixed;right:14px;bottom:4.5rem;z-index:9999;max-width:min(420px,92vw);
      background:var(--panel,#181d1e);border:1px solid var(--line,#4a514e);color:var(--ink,#f1ede3);
      font:12px/1.4 "Courier New",monospace;box-shadow:0 8px 28px #0008}
    .rpc-panel>summary{cursor:pointer;padding:10px 12px;letter-spacing:.5px;text-transform:uppercase;list-style:none}
    .rpc-panel>summary::-webkit-details-marker{display:none}
    .rpc-panel[open]>summary{border-bottom:1px solid var(--line,#4a514e)}
    .rpc-panel-body{padding:12px;display:grid;gap:10px}
    .rpc-panel-body p{margin:0;color:var(--muted,#b5b9b0)}
    .rpc-panel-body label{display:grid;gap:6px;text-transform:uppercase;letter-spacing:.4px;font-size:10px;color:var(--muted,#b5b9b0)}
    .rpc-panel textarea{width:100%;box-sizing:border-box;background:transparent;color:inherit;
      border:0;border-bottom:1px solid #707a72;padding:8px 0;font:12px/1.35 "Courier New",monospace;resize:vertical}
    .rpc-panel-actions{display:flex;gap:8px;flex-wrap:wrap}
    .rpc-panel button{border:1px solid var(--line,#4a514e);background:transparent;color:inherit;
      padding:8px 12px;cursor:pointer;text-transform:uppercase;letter-spacing:.4px;font:700 10px "Courier New",monospace}
    .rpc-panel button:hover{background:var(--brand,#8d36a8);border-color:var(--brand,#8d36a8);color:#fff}
    .rpc-panel-active{font-size:10px;word-break:break-all}
    .rpc-panel code{color:var(--acid,#c8f169)}
  `;
  document.head.appendChild(style);

  document.getElementById("rpc-pulse").value = (local.pulsechain || []).join("\n");
  document.getElementById("rpc-eth").value = (local.ethereum || []).join("\n");

  const active = window.__HEX_CALC_RPC__;
  document.getElementById("rpc-active").textContent = active
    ? `Active Pulse: ${(active.pulsechain || []).join(" → ")}\nActive Eth: ${(active.ethereum || []).join(" → ")}`
    : "RPC boot not loaded on this page.";

  document.getElementById("rpc-save").onclick = () => {
    const pulse = document
      .getElementById("rpc-pulse")
      .value.split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    const eth = document
      .getElementById("rpc-eth")
      .value.split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    localStorage.setItem(
      KEY(),
      JSON.stringify({ pulsechain: pulse, ethereum: eth }),
    );
    location.reload();
  };

  document.getElementById("rpc-clear").onclick = () => {
    localStorage.removeItem(KEY());
    location.reload();
  };
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", mount);
} else {
  mount();
}
