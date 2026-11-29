import assert from "node:assert/strict";
import { test } from "node:test";
import { isReadOnlyTool } from "./belo-mcp.js";

test("MCP de Belo: solo entran herramientas de lectura", () => {
    for (const name of ["get_balance", "list_movements", "getAccounts", "search_contacts", "usd_mxn_quote", "balances"]) {
        assert.equal(isReadOnlyTool(name), true, name);
    }
    for (const name of ["transfer", "send_money", "swap", "create_order", "buy_crypto", "exchange", "withdraw", "pay_invoice", "convert_currency", "deposit_to_piggy", "getaway_transfer"]) {
        assert.equal(isReadOnlyTool(name), false, name);
    }
});
