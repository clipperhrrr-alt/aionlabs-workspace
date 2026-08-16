import { createClientFromRequest } from "npm:@base44/sdk@0.8.31";

Deno.serve(async (req) => {
  const body = await req.json();
  const action = body.action || "text2video";
  const apiKey = Deno.env.get("KLING_API_KEY");

  if (!apiKey) {
    return new Response(JSON.stringify({ success: false, error: "Kling API key not configured" }), { headers: { "Content-Type": "application/json" } });
  }

  const BASE_URL = "https://api.klingai.com";
  const headers = {
    "Authorization": `Bearer ${apiKey}`,
    "Content-Type": "application/json"
  };

  try {
    if (action === "text2video") {
      // === TEXT TO VIDEO ===
      const response = await fetch(`${BASE_URL}/v1/videos/text2video`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          model_name: body.model_name || "kling-v1",
          prompt: body.prompt,
          duration: body.duration || "5",
          aspect_ratio: body.aspect_ratio || "16:9",
          mode: body.mode || "std",
          ...(body.negative_prompt && { negative_prompt: body.negative_prompt }),
          ...(body.cfg_scale && { cfg_scale: body.cfg_scale }),
          ...(body.callback_url && { callback_url: body.callback_url }),
          ...(body.external_task_id && { external_task_id: body.external_task_id })
        })
      });
      const data = await response.json();
      return new Response(JSON.stringify({ success: data.code === 0, data }), { headers: { "Content-Type": "application/json" } });

    } else if (action === "image2video") {
      // === IMAGE TO VIDEO ===
      const requestBody = {
        model_name: body.model_name || "kling-v1",
        prompt: body.prompt,
        image: body.image,
        duration: body.duration || "5",
        aspect_ratio: body.aspect_ratio || "16:9",
        mode: body.mode || "std"
      };
      if (body.negative_prompt) requestBody.negative_prompt = body.negative_prompt;
      if (body.cfg_scale) requestBody.cfg_scale = body.cfg_scale;
      if (body.callback_url) requestBody.callback_url = body.callback_url;
      if (body.tail_image) requestBody.tail_image = body.tail_image;

      const response = await fetch(`${BASE_URL}/v1/videos/image2video`, {
        method: "POST",
        headers,
        body: JSON.stringify(requestBody)
      });
      const data = await response.json();
      return new Response(JSON.stringify({ success: data.code === 0, data }), { headers: { "Content-Type": "application/json" } });

    } else if (action === "video_extend") {
      // === VIDEO EXTENSION ===
      const response = await fetch(`${BASE_URL}/v1/videos/video-extend`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          model_name: body.model_name || "kling-v1",
          video_id: body.video_id,
          prompt: body.prompt || "",
          mode: body.mode || "std",
          duration: body.duration || "5",
          ...(body.negative_prompt && { negative_prompt: body.negative_prompt }),
          ...(body.callback_url && { callback_url: body.callback_url })
        })
      });
      const data = await response.json();
      return new Response(JSON.stringify({ success: data.code === 0, data }), { headers: { "Content-Type": "application/json" } });

    } else if (action === "lip_sync") {
      // === LIP SYNC ===
      const requestBody = {
        input: {
          mode: body.mode || "text2video",
          ...(body.video_id && { video_id: body.video_id }),
          ...(body.video_url && { video_url: body.video_url }),
          ...(body.text && { text: body.text }),
          ...(body.voice_id && { voice_id: body.voice_id }),
          ...(body.voice_language && { voice_language: body.voice_language }),
          ...(body.voice_speed && { voice_speed: body.voice_speed })
        }
      };
      if (body.callback_url) requestBody.callback_url = body.callback_url;

      const response = await fetch(`${BASE_URL}/v1/videos/lip-sync`, {
        method: "POST",
        headers,
        body: JSON.stringify(requestBody)
      });
      const data = await response.json();
      return new Response(JSON.stringify({ success: data.code === 0, data }), { headers: { "Content-Type": "application/json" } });

    } else if (action === "effects") {
      // === VIDEO EFFECTS ===
      const response = await fetch(`${BASE_URL}/v1/videos/effects`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          model_name: body.model_name || "kling-v1",
          input: body.input,
          ...(body.callback_url && { callback_url: body.callback_url })
        })
      });
      const data = await response.json();
      return new Response(JSON.stringify({ success: data.code === 0, data }), { headers: { "Content-Type": "application/json" } });

    } else if (action === "image_gen") {
      // === IMAGE GENERATION ===
      const response = await fetch(`${BASE_URL}/v1/images/generations`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          model_name: body.model_name || "kling-v1",
          prompt: body.prompt,
          n: body.n || 1,
          size: body.size || "1024*1024",
          ...(body.negative_prompt && { negative_prompt: body.negative_prompt }),
          ...(body.cfg_scale && { cfg_scale: body.cfg_scale }),
          ...(body.callback_url && { callback_url: body.callback_url })
        })
      });
      const data = await response.json();
      return new Response(JSON.stringify({ success: data.code === 0, data }), { headers: { "Content-Type": "application/json" } });

    } else if (action === "status") {
      // === CHECK TASK STATUS ===
      const taskType = body.task_type || "text2video";
      const taskId = body.task_id;
      if (!taskId) {
        return new Response(JSON.stringify({ success: false, error: "task_id required" }), { headers: { "Content-Type": "application/json" } });
      }

      const response = await fetch(`${BASE_URL}/v1/videos/${taskType}/${taskId}`, { headers });
      const data = await response.json();
      return new Response(JSON.stringify({ success: data.code === 0, data }), { headers: { "Content-Type": "application/json" } });

    } else if (action === "image_status") {
      // === CHECK IMAGE TASK STATUS ===
      const taskId = body.task_id;
      if (!taskId) {
        return new Response(JSON.stringify({ success: false, error: "task_id required" }), { headers: { "Content-Type": "application/json" } });
      }

      const response = await fetch(`${BASE_URL}/v1/images/generations/${taskId}`, { headers });
      const data = await response.json();
      return new Response(JSON.stringify({ success: data.code === 0, data }), { headers: { "Content-Type": "application/json" } });

    } else {
      return new Response(JSON.stringify({
        success: false,
        error: "Invalid action",
        available_actions: ["text2video", "image2video", "video_extend", "lip_sync", "effects", "image_gen", "status", "image_status"],
        models: ["kling-v1", "kling-v3"],
        params: {
          text2video: { model_name: "kling-v1|kling-v3", prompt: "string", duration: "5|10", aspect_ratio: "16:9|9:16|1:1|4:3|3:4", mode: "std|pro" },
          image2video: { model_name: "kling-v1|kling-v3", prompt: "string", image: "url", duration: "5|10", mode: "std|pro" },
          status: { task_id: "string", task_type: "text2video|image2video|video-extend|lip-sync|effects" }
        }
      }), { headers: { "Content-Type": "application/json" } });
    }
  } catch (error) {
    return new Response(JSON.stringify({ success: false, error: error.message }), { headers: { "Content-Type": "application/json" } });
  }
});
