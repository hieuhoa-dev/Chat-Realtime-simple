"use client";

import {useState, useRef, useEffect} from "react";
import Pusher from "pusher-js";

interface Message {
    user: string;
    text: string;
}

export const ChatUi = () => {
    const [messages, setMessages] = useState<Message[]>([]);
    const [user, setUser] = useState("");
    const [text, setText] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [connectionStatus, setConnectionStatus] = useState("Connecting...");

    useEffect(() => {
        const pusherKey = process.env.NEXT_PUBLIC_PUSHER_KEY!;
        const pusherCluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER!;

        if (!pusherKey || !pusherCluster) {
            setError("Missing .env");
            return;
        }

        const pusher = new Pusher(pusherKey, {
            cluster: pusherCluster,
        });

        pusher.connection.bind('connected', () => {
            setConnectionStatus("Connected");
            setError(null);
        });

        pusher.connection.bind('disconnected', () => {
            setConnectionStatus("Disconnected");
        });

        pusher.connection.bind('failed', () => {
            setConnectionStatus("Connection failed");
            setError("Failed to connect to Pusher");
        });

        const channel = pusher.subscribe("chat");

        channel.bind("new-message", (data: Message) => {
            console.log("New message:", data);
            setMessages((prev) => [...prev, data]);
        });

        return () => {
            channel.unbind_all();
            channel.unsubscribe();
            pusher.disconnect();
        };
    }, []);

    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({behavior: 'smooth'});
    }, [messages]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user || !text) return;

        setIsLoading(true);
        setError(null);

        try {
            const serverUrl = process.env.NEXT_PUBLIC_SERVER_URL!;
            console.log(`Sending to: ${serverUrl}/api/message`);

            const response = await fetch(`${serverUrl}/api/message`, {
                method: "POST",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify({user, text}),
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const result = await response.text();
            console.log("Server response:", result);
            setText("");
        } catch (error) {
            console.error("Failed to send message:", error);
            setError(error instanceof Error ? error.message : "Failed to send message");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
            <div className="flex flex-col max-w-4xl mx-auto h-full bg-white shadow-2xl rounded-lg overflow-hidden">
                {/* Header */}
                <div className="bg-blue-600 text-white p-4 shadow-lg">
                    <div className="flex items-center justify-between">
                        <div>
                            <h1 className="text-2xl font-bold flex items-center gap-2">
                                Chat Realtime
                            </h1>
                            <p className="text-sm opacity-75">Status: {connectionStatus}</p>
                        </div>
                    </div>
                </div>

                {/* Error Display */}
                {error && (
                    <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3">
                        <strong>Error:</strong> {error}
                    </div>
                )}

                {/* Messages Container */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gray-50">
                    {messages.map((message, index) => (
                        <div
                            key={index}
                            className={`flex w-full ${user === message.user ? 'justify-end' : 'justify-start'}`}
                        >
                            <div
                                className={`p-3 rounded-lg shadow-2xs animate-fade-in max-w-3/4
                                ${user === message.user
                                    ? "bg-blue-600 text-white rounded-br-none"
                                    : "bg-blue-100 text-black rounded-bl-none"}`
                                }>
                                <p>
                                    <strong>{message.user}</strong>
                                </p>
                                <p>
                                    {message.text}
                                </p>
                            </div>
                        </div>
                    ))}
                    <div ref={messagesEndRef}/>
                </div>

                {/* Input Form */}
                <div className="bg-white border-t border-gray-200 p-4">
                    <form onSubmit={handleSubmit} className="flex gap-3 items-end">
                        <input
                            type="text"
                            placeholder="Your name"
                            value={user}
                            onChange={(e) => setUser(e.target.value)}
                            className="px-3 py-3 border-2 text-black border-gray-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                            disabled={isLoading}
                        />
                        <input
                            type="text"
                            placeholder="Type a message..."
                            value={text}
                            onChange={(e) => setText(e.target.value)}
                            className="flex-1 text-black px-4 py-3 border-2 border-gray-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                            autoFocus
                            disabled={isLoading}
                        />
                        <button
                            type="submit"
                            disabled={isLoading || !user || !text}
                            className="px-6 py-3 bg-blue-600 text-white rounded-2xl hover:bg-blue-700 disabled:opacity-50"
                        >
                            {isLoading ? "Sending..." : "Send"}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};
