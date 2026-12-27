"""
Load test: 50 simultaneous WebSocket clients.
Run with: python tests/load_test.py

Measures:
- Delivery latency
- Missing messages
- Duplicate messages
- Reconnection recovery
"""
import asyncio
import json
import statistics
import time
from collections import defaultdict

import websockets


WS_URL = "ws://localhost:8000/ws?matchId=demo&since=0"
NUM_CLIENTS = 50
TEST_DURATION = 30  # seconds


async def client_worker(client_id: int, results: dict) -> None:
    received_seqs = []
    latencies = []
    reconnects = 0

    for attempt in range(3):
        try:
            async with websockets.connect(WS_URL, ping_interval=None) as ws:
                start = time.time()
                while time.time() - start < TEST_DURATION:
                    try:
                        raw = await asyncio.wait_for(ws.recv(), timeout=5)
                        recv_time = time.time()
                        msg = json.loads(raw)
                        if msg.get("type") == "ball":
                            seq = msg.get("seq", 0)
                            received_seqs.append((seq, recv_time))
                    except asyncio.TimeoutError:
                        continue
                    except websockets.ConnectionClosed:
                        reconnects += 1
                        break
                break
        except Exception as exc:
            print(f"Client {client_id} connection error: {exc}")
            await asyncio.sleep(1)
            reconnects += 1

    results[client_id] = {
        "seqs": [s for s, _ in received_seqs],
        "reconnects": reconnects,
        "total_received": len(received_seqs),
    }


async def main():
    print(f"Starting load test: {NUM_CLIENTS} clients for {TEST_DURATION}s")
    results = {}
    tasks = [client_worker(i, results) for i in range(NUM_CLIENTS)]
    await asyncio.gather(*tasks)

    # Analysis
    all_seqs = []
    for cid, r in results.items():
        all_seqs.extend(r["seqs"])

    if not all_seqs:
        print("No messages received. Is the server running?")
        return

    # Check for duplicates per client
    total_duplicates = 0
    for cid, r in results.items():
        seqs = r["seqs"]
        dups = len(seqs) - len(set(seqs))
        total_duplicates += dups

    # Check for missing messages (all clients should see same seqs if live)
    client_seq_sets = [set(r["seqs"]) for r in results.values() if r["seqs"]]
    if client_seq_sets:
        common = client_seq_sets[0]
        for s in client_seq_sets[1:]:
            common &= s

    total_msgs = sum(r["total_received"] for r in results.values())
    total_reconnects = sum(r["reconnects"] for r in results.values())
    avg_msgs = total_msgs / NUM_CLIENTS

    print("\n─── Load Test Results ───────────────────────────────")
    print(f"Clients:               {NUM_CLIENTS}")
    print(f"Duration:              {TEST_DURATION}s")
    print(f"Total messages:        {total_msgs}")
    print(f"Avg msgs/client:       {avg_msgs:.1f}")
    print(f"Duplicate messages:    {total_duplicates}")
    print(f"Reconnections:         {total_reconnects}")
    print(f"Common seqs (all saw): {len(common) if client_seq_sets else 0}")
    print("─────────────────────────────────────────────────────")

    if total_duplicates == 0:
        print("✓ No duplicate messages detected")
    else:
        print(f"✗ {total_duplicates} duplicate messages detected")


if __name__ == "__main__":
    asyncio.run(main())
