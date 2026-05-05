import subprocess, os, sys, time, signal

# paths
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PRODUCER_SCRIPT = os.path.join(BASE_DIR, 'producer', 'clickstream_producer.py')
SPARK_SCRIPT = os.path.join(BASE_DIR, 'spark', 'stream_processor.py')
BACKEND_SCRIPT = os.path.join(BASE_DIR, 'backend', 'main.py')

processes = []

# start a script in subprocess 
def start_process(name, script_path, extra_args=None):
    print(f"  [STARTING] {name}...")
    args = [sys.executable, script_path]
    if extra_args:
        args += extra_args
    process = subprocess.Popen(
        args,
        cwd=os.path.dirname(script_path)
    )
    processes.append((name, process))
    print(f"  [RUNNING]  {name} — PID {process.pid}")
    return process

# shutdown handler
def shutdown(signum=None, frame=None):
    print()
    print("=" * 55)
    print("  Shutting down all services...")
    print("=" * 55)
    for name, process in processes:
        print(f"  [STOPPING] {name} (PID {process.pid})...")
        process.terminate()
        try:
            process.wait(timeout=5)
            print(f"  [STOPPED]  {name}")
        except subprocess.TimeoutExpired:
            process.kill()
            print(f"  [KILLED]   {name}")
    print("  All services stopped.")
    sys.exit(0)


def main():
    print()
    print("=" * 55)
    print("  E-Commerce Pipeline Launcher")
    print("=" * 55)
    print()
    print("  Make sure Docker is running first!")
    print()
    
    # Register shutdown handler
    signal.signal(signal.SIGINT, shutdown)
    signal.signal(signal.SIGTERM, shutdown)

    # Start all services
    start_process("Kafka Producer",    PRODUCER_SCRIPT)
    time.sleep(3)  # wait before starting spark

    start_process("Spark Processor",   SPARK_SCRIPT)
    time.sleep(5)  # wait before starting backend

    print("  [STARTING] FastAPI Backend...")
    backend_process = subprocess.Popen(
        [sys.executable, "-m", "uvicorn", "backend.main:app",
        "--host", "0.0.0.0", "--port", "8000", "--reload"],
        cwd=BASE_DIR
    )
    processes.append(("FastAPI Backend", backend_process))
    print(f"  [RUNNING]  FastAPI Backend — PID {backend_process.pid}")

    print()
    print("=" * 55)
    print("  All services running!")
    print("  Press Ctrl+C to stop everything")
    print("=" * 55)
    print()

    # ── Monitor processes ──
    while True:
        for name, process in processes:
            retcode = process.poll()
            if retcode is not None:
                print(f"  [WARNING] {name} stopped unexpectedly "
                      f"(exit code {retcode})")
        time.sleep(5)

if __name__ == '__main__':
    main()