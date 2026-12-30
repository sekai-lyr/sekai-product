package com.sekai.monitor.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "sekai_mon_telemetry", indexes = {
        @Index(name = "idx_mon_tele_robot_time", columnList = "robot_id,received_at"),
        @Index(name = "idx_mon_tele_received_at", columnList = "received_at")
})
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TelemetrySnapshot {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "robot_id", nullable = false, length = 64)
    private String robotId;

    @Column(name = "client_timestamp_ms")
    private Long clientTimestampMs;

    @Column(name = "lidar_ping_ok")
    private Boolean lidarPingOk;

    @Column(name = "lidar_cloud_hz")
    private Double lidarCloudHz;

    @Column(name = "lidar_scan_hz")
    private Double lidarScanHz;

    @Column(name = "nearest_obstacle_m")
    private Double nearestObstacleM;

    @Column(name = "nav_state", length = 32)
    private String navState;

    @Column(name = "odom_hz")
    private Double odomHz;

    @Column(name = "pose_x")
    private Double poseX;

    @Column(name = "pose_y")
    private Double poseY;

    @Column(name = "pose_yaw_deg")
    private Double poseYawDeg;

    @Column(name = "cmd_vx")
    private Double cmdVx;

    @Column(name = "cmd_vy")
    private Double cmdVy;

    @Column(name = "cmd_wz")
    private Double cmdWz;

    @Column(name = "usb_port_present")
    private Boolean usbPortPresent;

    @Column(name = "big_yaw_hz")
    private Double bigYawHz;

    @Column(name = "autoaim_pose_hz")
    private Double autoaimPoseHz;

    @Column(name = "target_hz")
    private Double targetHz;

    @Column(name = "target_max_gap_ms")
    private Double targetMaxGapMs;

    @Column(name = "target_locked")
    private Boolean targetLocked;

    @Column(name = "target_id")
    private Integer targetId;

    @Column(name = "target_distance_m")
    private Double targetDistanceM;

    @Column(name = "cpu_percent")
    private Double cpuPercent;

    @Column(name = "mem_percent")
    private Double memPercent;

    @Column(name = "payload_json", columnDefinition = "TEXT")
    private String payloadJson;

    @Column(name = "received_at", nullable = false, updatable = false)
    private LocalDateTime receivedAt;

    @PrePersist
    public void prePersist() {
        if (receivedAt == null) receivedAt = LocalDateTime.now();
    }
}
