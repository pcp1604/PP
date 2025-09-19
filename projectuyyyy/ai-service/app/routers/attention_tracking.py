from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
import numpy as np
from datetime import datetime, timedelta

router = APIRouter()

class AttentionData(BaseModel):
    timestamp: float
    eye_gaze_x: float
    eye_gaze_y: float
    head_pose_x: float
    head_pose_y: float
    head_pose_z: float
    blink_rate: float
    pupil_dilation: float

class AttentionTrackingRequest(BaseModel):
    sessionId: str
    userId: str
    attentionData: List[AttentionData]
    lessonId: Optional[str] = None

class AttentionAnalysis(BaseModel):
    focus_score: float
    distraction_level: float
    attention_trend: str
    recommendations: List[str]
    alerts: List[str]

class AttentionTrackingResponse(BaseModel):
    analysis: AttentionAnalysis
    success: bool = True
    message: str = "Attention analysis completed successfully"

@router.post("/", response_model=AttentionTrackingResponse)
async def analyze_attention(request: AttentionTrackingRequest):
    """
    Analyze attention tracking data and provide insights
    """
    try:
        if not request.attentionData:
            raise HTTPException(
                status_code=400,
                detail="No attention data provided"
            )
        
        # Convert to numpy arrays for analysis
        timestamps = np.array([d.timestamp for d in request.attentionData])
        eye_gaze_x = np.array([d.eye_gaze_x for d in request.attentionData])
        eye_gaze_y = np.array([d.eye_gaze_y for d in request.attentionData])
        head_pose_x = np.array([d.head_pose_x for d in request.attentionData])
        head_pose_y = np.array([d.head_pose_y for d in request.attentionData])
        head_pose_z = np.array([d.head_pose_z for d in request.attentionData])
        blink_rates = np.array([d.blink_rate for d in request.attentionData])
        pupil_dilations = np.array([d.pupil_dilation for d in request.attentionData])
        
        # Calculate focus score
        focus_score = calculate_focus_score(
            eye_gaze_x, eye_gaze_y, head_pose_x, head_pose_y, 
            head_pose_z, blink_rates, pupil_dilations
        )
        
        # Calculate distraction level
        distraction_level = calculate_distraction_level(
            eye_gaze_x, eye_gaze_y, head_pose_x, head_pose_y, 
            head_pose_z, blink_rates, pupil_dilations
        )
        
        # Analyze attention trend
        attention_trend = analyze_attention_trend(timestamps, focus_score)
        
        # Generate recommendations
        recommendations = generate_recommendations(focus_score, distraction_level, attention_trend)
        
        # Generate alerts
        alerts = generate_alerts(focus_score, distraction_level, attention_trend)
        
        analysis = AttentionAnalysis(
            focus_score=focus_score,
            distraction_level=distraction_level,
            attention_trend=attention_trend,
            recommendations=recommendations,
            alerts=alerts
        )
        
        return AttentionTrackingResponse(
            analysis=analysis,
            success=True,
            message="Attention analysis completed successfully"
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to analyze attention data: {str(e)}"
        )

def calculate_focus_score(eye_gaze_x, eye_gaze_y, head_pose_x, head_pose_y, head_pose_z, blink_rates, pupil_dilations):
    """Calculate overall focus score based on multiple factors"""
    try:
        # Normalize data to 0-1 range
        def normalize(data, min_val=None, max_val=None):
            if min_val is None:
                min_val = np.min(data)
            if max_val is None:
                max_val = np.max(data)
            return (data - min_val) / (max_val - min_val + 1e-8)
        
        # Eye gaze stability (lower variance = higher focus)
        gaze_variance = np.var(np.column_stack([eye_gaze_x, eye_gaze_y]), axis=1)
        gaze_stability = 1 - normalize(gaze_variance)
        
        # Head pose stability (lower variance = higher focus)
        head_variance = np.var(np.column_stack([head_pose_x, head_pose_y, head_pose_z]), axis=1)
        head_stability = 1 - normalize(head_variance)
        
        # Blink rate (normal range = higher focus)
        normal_blink_rate = 15-20  # blinks per minute
        blink_scores = 1 - np.abs(blink_rates - normal_blink_rate) / normal_blink_rate
        blink_scores = np.clip(blink_scores, 0, 1)
        
        # Pupil dilation (consistent = higher focus)
        pupil_consistency = 1 - normalize(np.std(pupil_dilations))
        
        # Weighted average
        weights = [0.3, 0.2, 0.2, 0.3]  # gaze, head, blink, pupil
        focus_score = np.average([
            np.mean(gaze_stability),
            np.mean(head_stability),
            np.mean(blink_scores),
            pupil_consistency
        ], weights=weights)
        
        return float(np.clip(focus_score, 0, 1))
        
    except Exception:
        return 0.5  # Default moderate focus

def calculate_distraction_level(eye_gaze_x, eye_gaze_y, head_pose_x, head_pose_y, head_pose_z, blink_rates, pupil_dilations):
    """Calculate distraction level based on attention patterns"""
    try:
        # Large eye movements indicate distraction
        eye_movements = np.sqrt(np.diff(eye_gaze_x)**2 + np.diff(eye_gaze_y)**2)
        large_movements = np.sum(eye_movements > np.percentile(eye_movements, 90))
        
        # Head movement indicates distraction
        head_movements = np.sqrt(np.diff(head_pose_x)**2 + np.diff(head_pose_y)**2 + np.diff(head_pose_z)**2)
        large_head_movements = np.sum(head_movements > np.percentile(head_movements, 90))
        
        # Abnormal blink patterns
        normal_blink_range = (10, 25)  # blinks per minute
        abnormal_blinks = np.sum((blink_rates < normal_blink_range[0]) | (blink_rates > normal_blink_range[1]))
        
        # Calculate distraction score
        total_data_points = len(eye_gaze_x)
        distraction_score = (large_movements + large_head_movements + abnormal_blinks) / (total_data_points * 3)
        
        return float(np.clip(distraction_score, 0, 1))
        
    except Exception:
        return 0.3  # Default moderate distraction

def analyze_attention_trend(timestamps, focus_scores):
    """Analyze attention trend over time"""
    try:
        if len(focus_scores) < 2:
            return "stable"
        
        # Calculate trend using linear regression
        x = np.arange(len(focus_scores))
        y = focus_scores
        slope = np.polyfit(x, y, 1)[0]
        
        if slope > 0.01:
            return "improving"
        elif slope < -0.01:
            return "declining"
        else:
            return "stable"
            
    except Exception:
        return "stable"

def generate_recommendations(focus_score, distraction_level, attention_trend):
    """Generate recommendations based on attention analysis"""
    recommendations = []
    
    if focus_score < 0.4:
        recommendations.append("Try to minimize distractions in your learning environment")
        recommendations.append("Consider taking short breaks every 25-30 minutes")
    
    if distraction_level > 0.6:
        recommendations.append("Close unnecessary browser tabs and applications")
        recommendations.append("Find a quieter study space if possible")
    
    if attention_trend == "declining":
        recommendations.append("Take a 5-10 minute break to refresh your focus")
        recommendations.append("Consider switching to a different topic temporarily")
    
    if focus_score > 0.8 and attention_trend == "improving":
        recommendations.append("Great focus! You're in a good learning zone")
    
    if not recommendations:
        recommendations.append("Keep up the good work! Your attention levels look healthy")
    
    return recommendations

def generate_alerts(focus_score, distraction_level, attention_trend):
    """Generate alerts for concerning attention patterns"""
    alerts = []
    
    if focus_score < 0.2:
        alerts.append("Very low focus detected - consider taking a break")
    
    if distraction_level > 0.8:
        alerts.append("High distraction level - environment may not be optimal for learning")
    
    if attention_trend == "declining" and focus_score < 0.5:
        alerts.append("Attention is declining - consider changing study approach")
    
    return alerts

@router.get("/metrics")
async def get_attention_metrics():
    """
    Get available attention tracking metrics
    """
    return {
        "metrics": [
            {
                "name": "eye_gaze_x",
                "description": "Horizontal eye gaze position",
                "unit": "pixels",
                "range": "0-1"
            },
            {
                "name": "eye_gaze_y",
                "description": "Vertical eye gaze position",
                "unit": "pixels",
                "range": "0-1"
            },
            {
                "name": "head_pose_x",
                "description": "Head rotation around X-axis",
                "unit": "degrees",
                "range": "-180 to 180"
            },
            {
                "name": "head_pose_y",
                "description": "Head rotation around Y-axis",
                "unit": "degrees",
                "range": "-180 to 180"
            },
            {
                "name": "head_pose_z",
                "description": "Head rotation around Z-axis",
                "unit": "degrees",
                "range": "-180 to 180"
            },
            {
                "name": "blink_rate",
                "description": "Number of blinks per minute",
                "unit": "blinks/min",
                "range": "0-60"
            },
            {
                "name": "pupil_dilation",
                "description": "Pupil dilation level",
                "unit": "relative",
                "range": "0-1"
            }
        ]
    }

@router.post("/calibrate")
async def calibrate_attention_tracking(calibration_data: List[AttentionData]):
    """
    Calibrate attention tracking for a specific user
    """
    try:
        if len(calibration_data) < 10:
            raise HTTPException(
                status_code=400,
                detail="At least 10 calibration data points required"
            )
        
        # Calculate baseline metrics
        eye_gaze_x = np.array([d.eye_gaze_x for d in calibration_data])
        eye_gaze_y = np.array([d.eye_gaze_y for d in calibration_data])
        head_pose_x = np.array([d.head_pose_x for d in calibration_data])
        head_pose_y = np.array([d.head_pose_y for d in calibration_data])
        head_pose_z = np.array([d.head_pose_z for d in calibration_data])
        blink_rates = np.array([d.blink_rate for d in calibration_data])
        pupil_dilations = np.array([d.pupil_dilation for d in calibration_data])
        
        baseline = {
            "eye_gaze_center": {
                "x": float(np.mean(eye_gaze_x)),
                "y": float(np.mean(eye_gaze_y))
            },
            "head_pose_center": {
                "x": float(np.mean(head_pose_x)),
                "y": float(np.mean(head_pose_y)),
                "z": float(np.mean(head_pose_z))
            },
            "baseline_blink_rate": float(np.mean(blink_rates)),
            "baseline_pupil_dilation": float(np.mean(pupil_dilations)),
            "calibration_timestamp": datetime.utcnow().isoformat()
        }
        
        return {
            "baseline": baseline,
            "success": True,
            "message": "Calibration completed successfully"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Calibration failed: {str(e)}"
        )
